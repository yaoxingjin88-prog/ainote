<template>
  <div class="todo-list">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2>今日待办</h2>
        <p class="date-text">{{ todayDate }}</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreateModal">
        新增任务
      </el-button>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <el-radio-group v-model="filterStatus" size="default" class="filter-radio">
        <el-radio-button value="all">全部</el-radio-button>
        <el-radio-button value="pending">待办</el-radio-button>
        <el-radio-button value="completed">已完成</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 任务统计 -->
    <div class="task-stats">
      <div class="stat-item">
        <div class="stat-icon" style="background: rgba(139, 92, 246, 0.15);">
          <el-icon color="#8B5CF6"><Calendar /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-num">{{ filteredTasks.length }}</div>
          <div class="stat-label">总任务</div>
        </div>
      </div>
      <div class="stat-item">
        <div class="stat-icon" style="background: rgba(16, 185, 129, 0.15);">
          <el-icon color="#10B981"><CircleCheck /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-num">{{ completedCount }}</div>
          <div class="stat-label">已完成</div>
        </div>
      </div>
      <div class="stat-item">
        <div class="stat-icon" style="background: rgba(245, 158, 11, 0.15);">
          <el-icon color="#F59E0B"><Clock /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-num">{{ pendingCount }}</div>
          <div class="stat-label">待办中</div>
        </div>
      </div>
    </div>

    <!-- 任务列表 -->
    <div class="task-list">
      <TransitionGroup name="task-fade">
        <div
          v-for="task in filteredTasks"
          :key="task.id"
          class="task-card"
        >
          <div class="task-left">
            <el-checkbox
              :model-value="task.status === 1"
              @change="toggleStatus(task)"
              size="large"
            />
            <div class="task-content">
              <div class="task-title" :class="{ 'task-completed': task.status === 1 }">
                {{ task.title }}
              </div>
              <div class="task-meta">
                <el-tag :type="getPriorityType(task.priority)" size="small" class="dark-tag">
                  {{ getPriorityText(task.priority) }}
                </el-tag>
                <el-tag :type="getStatusType(task.status)" size="small" effect="dark" class="dark-tag">
                  {{ getStatusText(task.status) }}
                </el-tag>
                <span v-if="task.remind_at" class="task-time">
                  <el-icon><Timer /></el-icon>
                  {{ formatTime(task.remind_at) }}
                </span>
              </div>
            </div>
          </div>

          <div class="task-actions">
            <el-button circle size="small" :icon="Edit" @click="openEditModal(task)" />
            <el-button circle size="small" type="danger" :icon="Delete" @click="openDeleteConfirm(task.id)" />
          </div>
        </div>
      </TransitionGroup>

      <div v-if="filteredTasks.length === 0 && !loading" class="empty-state">
        <div class="empty-icon">📝</div>
        <div class="empty-text">暂无任务，添加新任务吧！</div>
      </div>
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="showModal"
      :title="editingTodo ? '编辑任务' : '新增任务'"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" label-width="80px">
        <el-form-item label="任务标题">
          <el-input v-model="formData.title" placeholder="请输入任务标题" />
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="formData.priority" placeholder="请选择优先级">
            <el-option label="紧急" :value="2" />
            <el-option label="高" :value="1" />
            <el-option label="普通" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="formData.status" placeholder="请选择状态">
            <el-option label="未完成" :value="0" />
            <el-option label="已完成" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item label="提醒时间">
          <el-date-picker
            v-model="formData.remind_at"
            type="datetime"
            placeholder="选择提醒时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showModal = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 删除确认对话框 -->
    <el-dialog title="确认删除" v-model="showDeleteConfirm" width="400px">
      <p>确定要删除该待办吗？可到回收站恢复。</p>
      <template #footer>
        <el-button @click="showDeleteConfirm = false">取消</el-button>
        <el-button type="danger" @click="handleDeleteConfirm">确定删除</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  Plus,
  Edit,
  Delete,
  Calendar,
  CircleCheck,
  Clock,
  Timer
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useUserProfile } from '../composables/useUserProfile'
import { getTodos, createTodo, updateTodo, updateTodoStatus, deleteTodo } from '../api/todo'

const { user, fetchUserProfile } = useUserProfile()
const todos = ref([])
const loading = ref(false)
const showModal = ref(false)
const editingTodo = ref(null)
const showDeleteConfirm = ref(false)
const deleteTodoId = ref(null)
const filterStatus = ref('all')

const formData = ref({
  title: '',
  priority: 0,
  status: 0,
  remind_at: null
})

const todayDate = computed(() => {
  return new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })
})

// ==================== 计算属性 ====================
const filteredTasks = computed(() => {
  let result = [...todos.value]

  if (filterStatus.value !== 'all') {
    const statusMap = { pending: 0, completed: 1 }
    result = result.filter(task => task.status === statusMap[filterStatus.value])
  }

  return result.sort((a, b) => b.priority - a.priority)
})

const completedCount = computed(() =>
  todos.value.filter(t => t.status === 1).length
)
const pendingCount = computed(() =>
  todos.value.filter(t => t.status === 0).length
)

// ==================== 生命周期 ====================
onMounted(async () => {
  await fetchUserProfile()
  loadTodos()
})

const loadTodos = async () => {
  loading.value = true
  try {
    todos.value = await getTodos(user.id)
  } catch (error) {
    console.error('加载待办失败', error)
    ElMessage.error('加载待办失败')
  } finally {
    loading.value = false
  }
}

// ==================== 方法 ====================
const getPriorityText = (priority) => {
  if (priority === 2) return '紧急'
  return priority === 1 ? '高' : '普通'
}

const getPriorityType = (priority) => {
  if (priority === 2) return 'danger'
  if (priority === 1) return 'warning'
  return 'info'
}

const getStatusText = (status) => {
  return status === 0 ? '未完成' : '已完成'
}

const getStatusType = (status) => {
  return status === 0 ? 'warning' : 'success'
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const toggleStatus = async (task) => {
  try {
    const nextStatus = task.status === 0 ? 1 : 0
    await updateTodoStatus(task.id, nextStatus)
    task.status = nextStatus
    ElMessage.success(nextStatus === 1 ? '任务已完成！' : '任务已重新打开')
  } catch (error) {
    console.error('状态更新失败', error)
    ElMessage.error('状态更新失败')
  }
}

const openCreateModal = () => {
  editingTodo.value = null
  formData.value = { title: '', priority: 0, status: 0, remind_at: null }
  showModal.value = true
}

const openEditModal = (todo) => {
  editingTodo.value = todo
  formData.value = { title: todo.title, priority: todo.priority, status: todo.status, remind_at: todo.remind_at }
  showModal.value = true
}

const handleSubmit = async () => {
  if (!formData.value.title) {
    ElMessage.warning('请输入任务标题')
    return
  }

  try {
    if (editingTodo.value) {
      await updateTodo(editingTodo.value.id, {
        title: formData.value.title,
        priority: formData.value.priority,
        status: formData.value.status,
        remind_at: formData.value.remind_at
      })
      ElMessage.success('任务已更新')
    } else {
      await createTodo({
        userId: user.id,
        title: formData.value.title,
        priority: formData.value.priority,
        status: formData.value.status,
        remind_at: formData.value.remind_at
      })
      ElMessage.success('任务已添加')
    }
    showModal.value = false
    loadTodos()
  } catch (error) {
    console.error('保存失败', error)
    ElMessage.error('保存失败')
  }
}

const openDeleteConfirm = (id) => {
  deleteTodoId.value = id
  showDeleteConfirm.value = true
}

const handleDeleteConfirm = async () => {
  if (!deleteTodoId.value) return
  try {
    await deleteTodo(deleteTodoId.value)
    showDeleteConfirm.value = false
    ElMessage.success('任务已删除')
    loadTodos()
  } catch (error) {
    console.error('删除失败', error)
    ElMessage.error('删除失败')
  }
}
</script>

<style scoped>
.todo-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 0 0 20px 0;
}

/* ==================== 页面头部 ==================== */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-header .header-left h2 {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.page-header .date-text {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 6px 0 0 0;
}

/* ==================== 筛选栏 ==================== */
.filter-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.filter-radio :deep(.el-radio-button__inner) {
  background: var(--bg-item);
  border-color: var(--border-color);
  color: var(--text-secondary);
}

.filter-radio :deep(.el-radio-button__inner:hover) {
  color: var(--text-primary);
}

.filter-radio :deep(.el-radio-button__orig-radio:checked + .el-radio-button__inner) {
  background: var(--color-primary-500);
  border-color: var(--color-primary-500);
  color: #fff;
}

/* ==================== 任务统计 ==================== */
.task-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--card-bg);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  transition: var(--transition-all);
}

.stat-item:hover {
  background: var(--bg-item-hover);
  transform: translateY(-2px);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-num {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.2;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

/* ==================== 任务列表 ==================== */
.task-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-card {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  background: var(--card-bg);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  transition: var(--transition-all);
}

.task-card:hover {
  background: var(--bg-item-hover);
  transform: translateY(-2px);
  border-color: var(--border-color-hover);
}

.task-left {
  display: flex;
  gap: 16px;
  flex: 1;
}

.task-content {
  flex: 1;
}

.task-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
  transition: var(--transition-all);
}

.task-title.task-completed {
  text-decoration: line-through;
  opacity: 0.5;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.task-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-secondary);
}

.task-actions {
  display: flex;
  gap: 8px;
}

/* ==================== 空状态 ==================== */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-text {
  font-size: 16px;
  color: var(--text-secondary);
}

/* ==================== 列表动画 ==================== */
.task-fade-enter-active,
.task-fade-leave-active {
  transition: all 0.3s ease;
}

.task-fade-enter-from,
.task-fade-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

/* ==================== 移动端适配 ==================== */
@media (max-width: 768px) {
  .todo-container {
    padding: 16px;
  }

  .todo-header {
    flex-direction: column;
    gap: 16px;
    margin-bottom: 16px;
  }

  .header-stats {
    width: 100%;
    justify-content: space-between;
  }

  .stat-item {
    flex: 1;
    justify-content: center;
  }

  .todo-toolbar {
    flex-wrap: wrap;
    gap: 12px;
  }

  .filter-group {
    width: 100%;
    order: 2;
  }

  .filter-btn {
    flex: 1;
  }

  .add-btn {
    width: 100%;
    order: 1;
  }

  .task-item {
    padding: 12px 16px;
  }

  .task-content {
    flex-wrap: wrap;
    gap: 8px;
  }

  .task-main {
    width: 100%;
  }

  .task-meta {
    width: 100%;
    margin-left: 36px;
  }

  .task-actions {
    margin-left: auto;
  }
}

@media (max-width: 480px) {
  .header-stats {
    flex-wrap: wrap;
    gap: 8px;
  }

  .stat-item {
    min-width: calc(50% - 4px);
  }

  .task-text {
    font-size: 14px;
  }
}
</style>
