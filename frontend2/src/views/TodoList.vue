<script setup>
import { ref, onMounted } from 'vue'
import { ElButton, ElCard, ElTable, ElTableColumn, ElDialog, ElInput, ElForm, ElFormItem, ElSelect, ElOption, ElMessage, ElTag, ElDatePicker } from 'element-plus'
import { useUserProfile } from '../composables/useUserProfile'
import { getTodos, createTodo, updateTodo, updateTodoStatus, deleteTodo } from '../api/todo'

const { user, fetchUserProfile } = useUserProfile()
const todos = ref([])
const loading = ref(false)
const showModal = ref(false)
const editingTodo = ref(null)
const showDeleteConfirm = ref(false)
const deleteTodoId = ref(null)
const formData = ref({
  title: '',
  priority: 0,
  status: 0,
  remind_at: null
})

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
    ElMessage.warning('请填写任务内容')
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
      ElMessage.success('任务已创建')
    }
    showModal.value = false
    loadTodos()
  } catch (error) {
    console.error('保存失败', error)
    ElMessage.error('保存失败')
  }
}

const toggleStatus = async (todo) => {
  try {
    const nextStatus = todo.status === 0 ? 1 : 0
    await updateTodoStatus(todo.id, nextStatus)
    todo.status = nextStatus
    ElMessage.success('状态更新成功')
  } catch (error) {
    console.error('状态更新失败', error)
    ElMessage.error('状态更新失败')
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
    ElMessage.success('删除成功')
    loadTodos()
  } catch (error) {
    console.error('删除失败', error)
    ElMessage.error('删除失败')
  }
}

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
</script>

<template>
  <div class="todo-list">
    <div class="page-header">
      <h2>待办事项</h2>
      <ElButton type="primary" @click="openCreateModal">新建待办</ElButton>
    </div>

    <ElCard>
      <ElTable :data="todos" :loading="loading" border stripe>
        <template #empty>
          <el-empty description="暂无待办事项" :image-size="80" />
        </template>
        <ElTableColumn prop="title" label="任务内容" />
        <ElTableColumn prop="priority" label="优先级" width="120">
          <template #default="scope">
            <ElTag :type="getPriorityType(scope.row.priority)" class="dark-tag">
              {{ getPriorityText(scope.row.priority) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="status" label="状态" width="120">
          <template #default="scope">
            <ElTag :type="getStatusType(scope.row.status)" class="dark-tag">
              {{ getStatusText(scope.row.status) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="创建时间" width="160">
          <template #default="scope">
            {{ formatTime(scope.row.created_at) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="240">
          <template #default="scope">
            <ElButton size="small" @click="toggleStatus(scope.row)">
              {{ scope.row.status === 0 ? '完成' : '未完成' }}
            </ElButton>
            <ElButton size="small" type="primary" @click="openEditModal(scope.row)">编辑</ElButton>
            <ElButton size="small" type="danger" @click="openDeleteConfirm(scope.row.id)">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>

    <ElDialog :title="editingTodo ? '编辑待办' : '新建待办'" v-model="showModal">
      <ElForm :model="formData" label-width="80px">
        <ElFormItem label="任务内容">
          <ElInput v-model="formData.title" placeholder="请输入任务内容" />
        </ElFormItem>
        <ElFormItem label="优先级">
          <ElSelect v-model="formData.priority">
            <ElOption :value="0" label="普通" />
            <ElOption :value="1" label="高" />
            <ElOption :value="2" label="紧急" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="状态">
          <ElSelect v-model="formData.status">
            <ElOption :value="0" label="未完成" />
            <ElOption :value="1" label="已完成" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="提醒时间">
          <ElDatePicker
            v-model="formData.remind_at"
            type="datetime"
            placeholder="选择提醒时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="showModal = false">取消</ElButton>
        <ElButton type="primary" @click="handleSubmit">确定</ElButton>
      </template>
    </ElDialog>

    <ElDialog title="确认删除" v-model="showDeleteConfirm">
      <p>确定要删除该待办吗？可到回收站恢复。</p>
      <template #footer>
        <ElButton @click="showDeleteConfirm = false">取消</ElButton>
        <ElButton type="danger" @click="handleDeleteConfirm">确定删除</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.todo-list {
  padding: 0 0 20px 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  color: var(--text-primary);
}
</style>