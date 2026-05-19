<script setup>
import { ref, onMounted } from 'vue'
import { ElButton, ElCard, ElTable, ElTableColumn, ElDialog, ElInput, ElForm, ElFormItem, ElMessage, ElSelect, ElOption } from 'element-plus'
import { getCategories, createCategory, updateCategory, deleteCategory, getCategoryStats, getNotesByCategory } from '../api/category'
import { useUserProfile } from '../composables/useUserProfile'

const { user, fetchUserProfile } = useUserProfile()

const categories = ref([])
const categoryStats = ref({})
const loading = ref(false)
const showModal = ref(false)
const editingCategory = ref(null)
const formData = ref({ name: '', parent_id: 0 })
const showDeleteConfirm = ref(false)
const deleteCategoryId = ref(null)

const notes = ref([])
const showNotesDialog = ref(false)
const selectedCategory = ref(null)

onMounted(async () => {
  await fetchUserProfile()
  loadCategories()
})

const loadCategories = async () => {
  if (loading.value) return
  loading.value = true
  try {
    const categoryRes = await getCategories(user.id)
    categories.value = categoryRes

    try {
      const statsRes = await getCategoryStats(user.id)
      const stats = {}
      statsRes.categoryStats.forEach(item => { stats[item.category_id] = item.count })
      categoryStats.value = stats
    } catch (statsError) {
      console.warn('获取统计数据失败:', statsError)
    }
  } catch (error) {
    console.error('获取分类数据失败:', error)
    ElMessage.error('获取分类数据失败')
  } finally {
    loading.value = false
  }
}

const getNoteCount = (categoryId) => categoryStats.value[categoryId] || 0

const loadNotesByCategory = async (categoryId) => {
  selectedCategory.value = categories.value.find(c => c.id === categoryId)
  showNotesDialog.value = true
  try {
    const response = await getNotesByCategory(categoryId, user.id)
    notes.value = response
  } catch (error) {
    console.error('获取笔记失败:', error)
    ElMessage.error('获取笔记失败')
  }
}

const openCreateModal = () => {
  editingCategory.value = null
  formData.value = { name: '', parent_id: 0 }
  showModal.value = true
}

const openEditModal = (category) => {
  editingCategory.value = category
  formData.value = { name: category.name, parent_id: category.parent_id || 0 }
  showModal.value = true
}

const handleSubmit = async () => {
  if (!formData.value.name || !formData.value.name.trim()) {
    ElMessage.warning('请输入分类名称')
    return
  }
  try {
    const data = {
      userId: user.id,
      name: formData.value.name,
      parent_id: formData.value.parent_id
    }
    const response = editingCategory.value
      ? await updateCategory(editingCategory.value.id, data)
      : await createCategory(data)
    showModal.value = false
    loadCategories()
    ElMessage.success('操作成功')
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const openDeleteConfirm = (id) => {
  deleteCategoryId.value = id
  showDeleteConfirm.value = true
}

const handleDeleteConfirm = async () => {
  if (!deleteCategoryId.value) return
  try {
    await deleteCategory(deleteCategoryId.value)
    showDeleteConfirm.value = false
    loadCategories()
    ElMessage.success('删除成功')
  } catch (error) {
    ElMessage.error('删除失败')
  }
}
</script>

<template>
  <div class="category-manage">
    <div class="page-header">
      <h2>分类管理</h2>
      <ElButton type="primary" @click="openCreateModal">新建分类</ElButton>
    </div>

    <ElCard class="content-card">
      <ElTable :data="categories" border stripe :loading="loading">
        <template #empty>
          <el-empty description="暂无分类" :image-size="80" />
        </template>
        <ElTableColumn prop="id" label="ID" width="80">
          <template #default="scope">
            {{ scope.$index + 1 }}
          </template>
        </ElTableColumn>
        <ElTableColumn prop="name" label="分类名称" />
        <ElTableColumn prop="parent_id" label="父级ID" width="100">
          <template #default="scope">
            {{ scope.row.parent_id || 0 }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="笔记数量" width="120">
          <template #default="scope">
            {{ getNoteCount(scope.row.id) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="280">
          <template #default="scope">
            <div class="operation-buttons">
              <ElButton size="small" @click="loadNotesByCategory(scope.row.id)">查看笔记</ElButton>
              <ElButton size="small" type="primary" @click="openEditModal(scope.row)">编辑</ElButton>
              <ElButton size="small" type="danger" @click="openDeleteConfirm(scope.row.id)">删除</ElButton>
            </div>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>

    <ElDialog :title="editingCategory ? '编辑分类' : '新建分类'" v-model="showModal">
      <ElForm :model="formData" label-width="80px">
        <ElFormItem label="分类名称">
          <ElInput v-model="formData.name" placeholder="请输入分类名称" />
        </ElFormItem>
        <ElFormItem label="父级分类">
          <ElSelect v-model="formData.parent_id" placeholder="请选择父级分类">
            <ElOption :value="0" label="无（顶级分类）" />
            <ElOption v-for="cat in categories" :key="cat.id" :value="cat.id" :label="cat.name" />
          </ElSelect>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="showModal = false">取消</ElButton>
        <ElButton type="primary" @click="handleSubmit">确定</ElButton>
      </template>
    </ElDialog>

    <ElDialog :title="selectedCategory?.name + ' - 笔记列表'" v-model="showNotesDialog" width="800px">
      <ElTable :data="notes" border stripe>
        <template #empty>
          <el-empty description="该分类暂无笔记" :image-size="80" />
        </template>
        <ElTableColumn prop="id" label="ID" width="80" />
        <ElTableColumn prop="title" label="标题" />
        <ElTableColumn prop="content" label="内容" show-overflow-tooltip />
        <ElTableColumn prop="created_at" label="创建时间" width="180" />
      </ElTable>
    </ElDialog>

    <ElDialog title="确认删除" v-model="showDeleteConfirm">
      <p>确定要删除该分类吗？此操作无法撤销。</p>
      <template #footer>
        <ElButton @click="showDeleteConfirm = false">取消</ElButton>
        <ElButton type="danger" @click="handleDeleteConfirm">确定删除</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.category-manage {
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

.content-card {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.operation-buttons {
  display: flex;
  gap: 8px;
}
</style>