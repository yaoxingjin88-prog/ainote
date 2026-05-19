<script setup>
import { ref, onMounted } from 'vue'
import { ElButton, ElCard, ElTable, ElTableColumn, ElDialog, ElInput, ElForm, ElFormItem, ElDatePicker, ElMessage } from 'element-plus'
import { getReminders, createTodo, updateTodo, deleteTodo } from '../api/todo'
import { useUserProfile } from '../composables/useUserProfile'

const { user, fetchUserProfile } = useUserProfile()
const reminders = ref([])
const loading = ref(false)
const showModal = ref(false)
const editingReminder = ref(null)
const formData = ref({
  title: '',
  remind_at: null
})
const showDeleteConfirm = ref(false)
const deleteReminderId = ref(null)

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

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<template>
  <div class="reminder">
    <div class="page-header">
      <h2>提醒</h2>
      <ElButton type="primary" @click="openCreateModal">新建提醒</ElButton>
    </div>

    <ElCard>
      <ElTable :data="reminders" :loading="loading" border stripe>
        <template #empty>
          <el-empty description="暂无提醒" :image-size="80" />
        </template>
        <ElTableColumn prop="title" label="提醒内容" />
        <ElTableColumn label="提醒时间" width="220">
          <template #default="scope">
            {{ formatTime(scope.row.remind_at) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="190">
          <template #default="scope">
            <ElButton size="small" type="primary" @click="openEditModal(scope.row)">编辑</ElButton>
            <ElButton size="small" type="danger" @click="openDeleteConfirm(scope.row.id)">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>

    <ElDialog :title="editingReminder ? '编辑提醒' : '新建提醒'" v-model="showModal">
      <ElForm :model="formData" label-width="80px">
        <ElFormItem label="提醒内容">
          <ElInput v-model="formData.title" placeholder="请输入提醒内容" />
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
      <p>确定要删除该提醒吗？此操作无法撤销。</p>
      <template #footer>
        <ElButton @click="showDeleteConfirm = false">取消</ElButton>
        <ElButton type="danger" @click="handleDeleteConfirm">确定删除</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.reminder {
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