<template>
  <div class="reminder">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2>提醒中心</h2>
        <p>管理你的任务提醒</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreateModal">
        添加提醒
      </el-button>
    </div>

    <!-- 筛选标签 -->
    <div class="filter-tabs">
      <div
        v-for="tab in tabs"
        :key="tab.value"
        class="tab-item"
        :class="{ active: activeTab === tab.value }"
        @click="activeTab = tab.value"
      >
        {{ tab.label }}
        <span v-if="tab.count !== undefined" class="tab-count">{{ tab.count }}</span>
      </div>
    </div>

    <!-- 提醒列表 -->
    <div class="reminder-list">
      <TransitionGroup name="reminder-fade">
        <div
          v-for="reminder in filteredReminders"
          :key="reminder.id"
          class="reminder-card"
          :class="{ overdue: isOverdue(reminder) }"
        >
          <div class="reminder-left">
            <div class="reminder-icon">
              <el-icon :size="24"><Bell /></el-icon>
            </div>
            <div class="reminder-content">
              <div class="reminder-title">{{ reminder.title }}</div>
              <div class="reminder-meta">
                <span class="reminder-time">
                  <el-icon><Clock /></el-icon>
                  {{ formatTime(reminder.remind_at) }}
                </span>
              </div>
            </div>
          </div>

          <div class="reminder-right">
            <div class="reminder-actions">
              <el-button circle size="small" :icon="Edit" @click="openEditModal(reminder)" />
              <el-button circle size="small" type="danger" :icon="Delete" @click="openDeleteConfirm(reminder.id)" />
            </div>
          </div>
        </div>
      </TransitionGroup>

      <div v-if="filteredReminders.length === 0 && !loading" class="empty-state">
        <div class="empty-icon">🔔</div>
        <div class="empty-text">暂无提醒，添加新提醒吧！</div>
      </div>
    </div>

    <!-- 添加/编辑对话框 -->
    <el-dialog
      v-model="showModal"
      :title="editingReminder ? '编辑提醒' : '添加提醒'"
      width="480px"
    >
      <el-form :model="formData" label-width="80px">
        <el-form-item label="提醒标题">
          <el-input v-model="formData.title" placeholder="请输入提醒标题" />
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
      <p>确定要删除该提醒吗？此操作无法撤销。</p>
      <template #footer>
        <el-button @click="showDeleteConfirm = false">取消</el-button>
        <el-button type="danger" @click="handleDeleteConfirm">确定删除</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Plus, Edit, Delete, Bell, Clock } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getReminders, createTodo, updateTodo, deleteTodo } from '../api/todo'
import { useUserProfile } from '../composables/useUserProfile'

const { user, fetchUserProfile } = useUserProfile()
const reminders = ref([])
const loading = ref(false)
const showModal = ref(false)
const editingReminder = ref(null)
const showDeleteConfirm = ref(false)
const deleteReminderId = ref(null)
const activeTab = ref('all')

const formData = ref({
  title: '',
  remind_at: null
})

// ==================== 筛选标签 ====================
const tabs = computed(() => [
  { label: '全部', value: 'all' },
  { label: '进行中', value: 'active', count: activeCount.value },
  { label: '已过期', value: 'overdue', count: overdueCount.value },
  { label: '已完成', value: 'completed', count: completedCount.value }
])

const activeCount = computed(() =>
  reminders.value.filter(r => !r.status && !isOverdue(r)).length
)
const overdueCount = computed(() =>
  reminders.value.filter(r => isOverdue(r)).length
)
const completedCount = computed(() =>
  reminders.value.filter(r => r.status === 1).length
)

// ==================== 计算属性 ====================
const filteredReminders = computed(() => {
  let result = [...reminders.value]

  if (activeTab.value === 'active') {
    result = result.filter(r => !r.status && !isOverdue(r))
  } else if (activeTab.value === 'overdue') {
    result = result.filter(r => isOverdue(r))
  } else if (activeTab.value === 'completed') {
    result = result.filter(r => r.status === 1)
  }

  // 过期的排前面，然后按创建时间倒序
  result.sort((a, b) => {
    if (isOverdue(a) && !isOverdue(b)) return -1
    if (!isOverdue(a) && isOverdue(b)) return 1
    return new Date(b.created_at) - new Date(a.created_at)
  })

  return result
})

// ==================== 方法 ====================
const isOverdue = (reminder) => {
  if (reminder.status === 1) return false
  if (!reminder.remind_at) return false
  return new Date() > new Date(reminder.remind_at)
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// ==================== 生命周期 ====================
onMounted(async () => {
  await fetchUserProfile()
  loadReminders()
})

const loadReminders = async () => {
  loading.value = true
  try {
    reminders.value = await getReminders(user.id)
  } catch (error) {
    console.error('加载提醒失败', error)
    ElMessage.error('加载提醒失败')
  } finally {
    loading.value = false
  }
}

const openCreateModal = () => {
  editingReminder.value = null
  formData.value = { title: '', remind_at: null }
  showModal.value = true
}

const openEditModal = (reminder) => {
  editingReminder.value = reminder
  formData.value = { title: reminder.title, remind_at: reminder.remind_at }
  showModal.value = true
}

const handleSubmit = async () => {
  if (!formData.value.title || !formData.value.remind_at) {
    ElMessage.warning('请填写提醒内容和提醒时间')
    return
  }

  try {
    if (editingReminder.value) {
      await updateTodo(editingReminder.value.id, {
        title: formData.value.title,
        remind_at: formData.value.remind_at
      })
      ElMessage.success('提醒更新成功')
    } else {
      await createTodo({
        userId: user.id,
        title: formData.value.title,
        remind_at: formData.value.remind_at,
        priority: 0,
        status: 0
      })
      ElMessage.success('提醒已保存')
    }
    showModal.value = false
    loadReminders()
  } catch (error) {
    console.error('保存失败', error)
    ElMessage.error('保存失败')
  }
}

const openDeleteConfirm = (id) => {
  deleteReminderId.value = id
  showDeleteConfirm.value = true
}

const handleDeleteConfirm = async () => {
  if (!deleteReminderId.value) return
  try {
    await deleteTodo(deleteReminderId.value)
    showDeleteConfirm.value = false
    ElMessage.success('删除成功')
    loadReminders()
  } catch (error) {
    console.error('删除失败', error)
    ElMessage.error('删除失败')
  }
}
</script>

<style scoped>
.reminder {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 24px;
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

.page-header .header-left p {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 6px 0 0 0;
}

/* ==================== 筛选标签 ==================== */
.filter-tabs {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 8px;
}

.tab-item {
  padding: 10px 20px;
  background: var(--bg-item);
  border-radius: var(--radius-full);
  color: var(--text-secondary);
  font-weight: 500;
  font-size: 14px;
  cursor: pointer;
  transition: var(--transition-all);
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  border: 1px solid var(--border-color);
}

.tab-item:hover {
  background: var(--bg-item-hover);
  color: var(--text-primary);
}

.tab-item.active {
  background: var(--color-primary-500);
  color: #fff;
  border-color: transparent;
}

.tab-count {
  background: rgba(0, 0, 0, 0.15);
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
}

/* ==================== 提醒列表 ==================== */
.reminder-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.reminder-card {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20px;
  background: var(--card-bg);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  transition: var(--transition-all);
}

.reminder-card:hover {
  background: var(--bg-item-hover);
  transform: translateY(-2px);
  border-color: var(--border-color-hover);
}

.reminder-card.overdue {
  border-left: 4px solid var(--color-danger-500);
  background: linear-gradient(90deg, rgba(239, 68, 68, 0.08), transparent);
}

.reminder-left {
  display: flex;
  gap: 16px;
  flex: 1;
}

.reminder-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, rgba(96, 165, 250, 0.15), rgba(34, 211, 238, 0.15));
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary-400);
  flex-shrink: 0;
}

.reminder-content {
  flex: 1;
}

.reminder-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
}

.reminder-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.reminder-time {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-secondary);
}

.reminder-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

.reminder-actions {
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
.reminder-fade-enter-active,
.reminder-fade-leave-active {
  transition: all 0.3s ease;
}

.reminder-fade-enter-from,
.reminder-fade-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}
</style>
