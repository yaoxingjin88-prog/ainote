<script setup>
import { ref, onMounted } from 'vue'
import { ElButton, ElCard, ElTable, ElTableColumn, ElMessage, ElDialog, ElTag } from 'element-plus'
import { getRecycleList, restoreItem, deleteItemPermanently } from '../api/recycle'
import { useUserProfile } from '../composables/useUserProfile'

const { user, fetchUserProfile } = useUserProfile()
const deletedItems = ref([])
const loading = ref(false)
const showRestoreDialog = ref(false)
const showDeleteDialog = ref(false)
const selectedItem = ref(null)

onMounted(async () => {
  await fetchUserProfile()
  loadDeletedItems()
})

const loadDeletedItems = async () => {
  loading.value = true
  try {
    deletedItems.value = await getRecycleList(user.id)
  } catch (error) {
    console.error('加载回收站数据失败', error)
    ElMessage.error('加载回收站数据失败')
  } finally {
    loading.value = false
  }
}

const formatTime = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const restoreItemAction = (item) => {
  selectedItem.value = item
  showRestoreDialog.value = true
}

const confirmRestore = async () => {
  if (!selectedItem.value) return
  try {
    await restoreItem(selectedItem.value.id, user.id, selectedItem.value.type)
    ElMessage.success('恢复成功')
    showRestoreDialog.value = false
    loadDeletedItems()
  } catch (error) {
    console.error('恢复失败', error)
    ElMessage.error('恢复失败')
  }
}

const openDeleteDialog = (item) => {
  selectedItem.value = item
  showDeleteDialog.value = true
}

const confirmDelete = async () => {
  if (!selectedItem.value) return
  try {
    await deleteItemPermanently(selectedItem.value.id, user.id, selectedItem.value.type)
    ElMessage.success('永久删除成功')
    showDeleteDialog.value = false
    loadDeletedItems()
  } catch (error) {
    console.error('删除失败', error)
    ElMessage.error('删除失败')
  }
}
</script>

<template>
  <div class="recycle-bin">
    <h2>回收站</h2>

    <ElCard>
      <ElTable :data="deletedItems" :loading="loading" border stripe>
        <template #empty>
          <el-empty description="回收站为空" :image-size="80" />
        </template>
        <ElTableColumn prop="title" label="标题" />
        <ElTableColumn label="类型" width="100">
          <template #default="scope">
            <ElTag :type="scope.row.type === 'todo' ? 'warning' : 'info'" class="dark-tag">
              {{ scope.row.type === 'todo' ? '待办' : '笔记' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="删除时间" width="180">
          <template #default="scope">
            {{ formatTime(scope.row.deleted_at) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="220">
          <template #default="scope">
            <ElButton size="small" type="primary" @click="restoreItemAction(scope.row)">恢复</ElButton>
            <ElButton size="small" type="danger" @click="openDeleteDialog(scope.row)">永久删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>

    <ElDialog title="确认恢复" v-model="showRestoreDialog">
      <p>确定要恢复 "{{ selectedItem?.title }}" 吗？</p>
      <template #footer>
        <ElButton @click="showRestoreDialog = false">取消</ElButton>
        <ElButton type="primary" @click="confirmRestore">确定</ElButton>
      </template>
    </ElDialog>

    <ElDialog title="确认永久删除" v-model="showDeleteDialog">
      <p>确定要永久删除 "{{ selectedItem?.title }}" 吗？此操作无法恢复。</p>
      <template #footer>
        <ElButton @click="showDeleteDialog = false">取消</ElButton>
        <ElButton type="danger" @click="confirmDelete">确定删除</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.recycle-bin {
  padding: 0 0 20px 0;
}

h2 {
  margin: 0 0 20px 0;
  color: var(--text-primary);
}
</style>
