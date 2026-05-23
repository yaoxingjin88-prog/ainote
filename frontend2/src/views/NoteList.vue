<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { noteApi } from '../api/notes'
import { Search, Plus, Star, CollectionTag, Calendar, Delete, Edit, Filter, Close, Document, Flag } from '@element-plus/icons-vue'

const router = useRouter()
const notes = ref([])
const tags = ref([])
const loading = ref(false)
const searchQuery = ref('')
const selectedTag = ref(null)
const showFavorites = ref(false)
const showPinned = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const filterDrawer = ref(false)

const fetchNotes = async (page = 1) => {
  loading.value = true
  try {
    const params = {
      page,
      pageSize: pageSize.value,
      search: searchQuery.value || undefined,
      tagId: selectedTag.value || undefined,
      isFavorite: showFavorites.value ? 'true' : undefined,
      isPinned: showPinned.value ? 'true' : undefined
    }
    const data = await noteApi.getNotes(params)
    if (page === 1) {
      notes.value = data.list
    } else {
      notes.value = [...notes.value, ...data.list]
    }
    total.value = data.total
    currentPage.value = data.page
  } catch (error) {
    ElMessage.error('获取笔记失败')
  } finally {
    loading.value = false
  }
}

const fetchTags = async () => {
  try {
    tags.value = await noteApi.getTags()
  } catch (error) {
    console.error('获取标签失败:', error)
  }
}

const handleSearch = () => {
  currentPage.value = 1
  fetchNotes(1)
}

const handleTagSelect = (tag) => {
  if (!tag) return
  selectedTag.value = selectedTag.value === tag.id ? null : tag.id
  currentPage.value = 1
  fetchNotes(1)
}

const toggleFavorite = async (note) => {
  try {
    const data = await noteApi.toggleFavorite(note.id)
    note.isFavorite = data.isFavorite
    ElMessage.success(data.message)
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const togglePin = async (note) => {
  try {
    const data = await noteApi.togglePin(note.id)
    note.isPinned = data.isPinned
    ElMessage.success(data.message)
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const deleteNote = async (note) => {
  try {
    await ElMessageBox.confirm('确定要删除这条笔记吗？', '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await noteApi.deleteNote(note.id)
    notes.value = notes.value.filter(n => n.id !== note.id)
    total.value--
    ElMessage.success('已移入回收站')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const viewNote = (note) => {
  router.push(`/notes/${note.id}`)
}

const editNote = (note) => {
  router.push(`/notes/edit/${note.id}`)
}

const createNote = () => {
  router.push('/notes/edit')
}

const clearFilters = () => {
  selectedTag.value = null
  showFavorites.value = false
  showPinned.value = false
  searchQuery.value = ''
  currentPage.value = 1
  fetchNotes(1)
}

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  if (days === 0) return '今天'
  else if (days === 1) return '昨天'
  else if (days < 7) return `${days}天前`
  else return `${date.getMonth() + 1}月${date.getDate()}日`
}

const getPreview = (content) => {
  if (!content) return '暂无内容'
  const text = content.replace(/[#*`>\-\[\]()]/g, '').trim()
  return text.length > 100 ? text.slice(0, 100) + '...' : text
}

const loadMore = () => {
  if (!loading.value && currentPage.value * pageSize.value < total.value) {
    fetchNotes(currentPage.value + 1)
  }
}

onMounted(() => {
  fetchNotes()
  fetchTags()
})
</script>

<template>
  <div class="page-container">
    <div class="note-header">
      <div class="header-left">
        <h1 class="page-title">智能笔记</h1>
        <p class="page-subtitle">共 {{ total }} 条笔记</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="createNote">
        新建笔记
      </el-button>
    </div>

    <div class="note-toolbar">
      <div class="search-box">
        <el-input
          v-model="searchQuery"
          placeholder="搜索笔记..."
          :prefix-icon="Search"
          class="search-input"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">搜索</el-button>
      </div>

      <div class="filter-buttons">
        <el-button
          :class="['filter-btn', { active: showFavorites }]"
          :icon="Star"
          @click="showFavorites = !showFavorites; fetchNotes(1)"
        >
          收藏
        </el-button>
        <el-button
          :class="['filter-btn', { active: showPinned }]"
          :icon="Flag"
          @click="showPinned = !showPinned; fetchNotes(1)"
        >
          置顶
        </el-button>
        <el-button
          :icon="Filter"
          @click="filterDrawer = true"
          class="filter-toggle"
        >
          筛选
        </el-button>
      </div>
    </div>

    <div class="note-content">
      <aside class="note-sidebar">
        <div class="sidebar-section">
          <h3 class="section-title">
            <el-icon :size="16"><CollectionTag /></el-icon>
            标签
          </h3>
          <div class="tag-list">
            <div
              v-for="tag in tags"
              :key="tag?.id"
              v-show="tag"
              :class="['tag-item', { active: selectedTag === tag?.id }]"
              :style="{ '--tag-color': tag?.color }"
              @click="handleTagSelect(tag)"
            >
              <span class="tag-dot"></span>
              <span>{{ tag?.name }}</span>
              <span class="tag-count">{{ tag?.noteCount }}</span>
            </div>
          </div>
        </div>
      </aside>

      <main class="note-list">
        <div v-if="notes.length === 0 && !loading" class="empty-state">
          <div class="empty-icon">
            <el-icon :size="48" color="var(--text-muted)"><Document /></el-icon>
          </div>
          <p>暂无笔记</p>
          <el-button type="primary" :icon="Plus" @click="createNote">
            创建第一条笔记
          </el-button>
        </div>

        <div v-else class="notes-grid">
          <div
            v-for="note in notes"
            :key="note.id"
            :class="['note-card', { pinned: note.isPinned }]"
            @click="viewNote(note)"
          >
            <div class="note-header-card">
              <div class="note-tags">
                <span
                  v-for="tag in note.tags"
                  :key="tag?.id"
                  v-show="tag"
                  class="note-tag"
                  :style="{ backgroundColor: tag?.color + '20', color: tag?.color }"
                >
                  {{ tag?.name }}
                </span>
              </div>
              <div class="note-actions">
                <el-button
                  :icon="Flag"
                  circle
                  size="small"
                  :class="['action-btn', { 'pinned-btn': note.isPinned }]"
                  @click.stop="togglePin(note)"
                />
                <el-button
                  :icon="Star"
                  circle
                  size="small"
                  :class="['action-btn', { active: note.isFavorite }]"
                  @click.stop="toggleFavorite(note)"
                />
                <el-button
                  :icon="Edit"
                  circle
                  size="small"
                  class="action-btn"
                  @click.stop="editNote(note)"
                />
                <el-button
                  :icon="Delete"
                  circle
                  size="small"
                  class="action-btn delete-btn"
                  @click.stop="deleteNote(note)"
                />
              </div>
            </div>

            <h3 class="note-title">{{ note.title }}</h3>
            <p class="note-preview">{{ getPreview(note.content) }}</p>

            <div class="note-footer">
              <span class="note-date">
                <el-icon :size="12"><Calendar /></el-icon>
                {{ formatDate(note.updated_at) }}
              </span>
            </div>
          </div>
        </div>

        <div v-if="total > pageSize && notes.length < total" class="load-more">
          <el-button
            type="text"
            @click="loadMore"
            class="load-more-btn"
            :loading="loading"
          >
            加载更多
          </el-button>
        </div>
      </main>
    </div>

    <el-drawer
      v-model="filterDrawer"
      title="筛选条件"
      :with-header="true"
    >
      <div class="filter-content">
        <div class="filter-section">
          <h4>标签</h4>
          <div class="filter-options">
            <div
              v-for="tag in tags"
              :key="tag?.id"
              v-show="tag"
              :class="['filter-option', { active: selectedTag === tag?.id }]"
              :style="{ '--tag-color': tag?.color }"
              @click="handleTagSelect(tag)"
            >
              <span class="option-dot"></span>
              {{ tag?.name }} ({{ tag?.noteCount }})
            </div>
          </div>
        </div>

        <div class="filter-section">
          <h4>状态</h4>
          <div class="filter-options">
            <div
              :class="['filter-option', { active: showFavorites }]"
              @click="showFavorites = !showFavorites"
            >
              <el-icon :size="14"><Star /></el-icon> 收藏
            </div>
            <div
              :class="['filter-option', { active: showPinned }]"
              @click="showPinned = !showPinned"
            >
              <el-icon :size="14"><Flag /></el-icon> 置顶
            </div>
          </div>
        </div>

        <div class="filter-actions">
          <el-button @click="clearFilters">重置</el-button>
          <el-button type="primary" @click="filterDrawer = false; fetchNotes(1)">确定</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.note-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.page-title {
  font-size: 22px;
  font-weight: 600;
  margin: 0;
  color: var(--text-primary);
}

.page-subtitle {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0;
}

.note-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 16px;
  background: var(--card-bg);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
}

.search-box {
  display: flex;
  gap: 8px;
}

.search-input {
  width: 300px;
}

.filter-buttons {
  display: flex;
  gap: 8px;
}

.filter-btn.active {
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue);
  border-color: rgba(59, 130, 246, 0.2);
}

.note-content {
  display: flex;
  gap: 20px;
}

.note-sidebar {
  width: 220px;
  flex-shrink: 0;
}

.sidebar-section {
  background: var(--card-bg);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  padding: 16px;
  margin-bottom: 16px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 12px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-color);
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 20px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  background: var(--bg-item);
}

.tag-item:hover {
  background: var(--bg-item-hover);
}

.tag-item.active {
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue);
}

.tag-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--tag-color, #3b82f6);
}

.tag-count {
  font-size: 11px;
  color: var(--text-muted);
}

.note-list {
  flex: 1;
  min-width: 0;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--text-muted);
}

.empty-icon {
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  font-size: 14px;
  margin-bottom: 16px;
}

.notes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.note-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 16px;
  cursor: pointer;
  transition: all 0.3s;
}

.note-card:hover {
  border-color: var(--border-color-hover);
  transform: translateY(-2px);
}

.note-card.pinned {
  border-left: 3px solid var(--accent-blue);
}

.note-header-card {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.note-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.note-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
}

.note-actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.note-card:hover .note-actions {
  opacity: 1;
}

.action-btn {
  background: transparent !important;
  border: none !important;
  color: var(--text-muted) !important;
}

.action-btn:hover {
  color: var(--text-primary) !important;
}

.action-btn.active {
  color: var(--color-warning-500) !important;
}

.action-btn.pinned-btn {
  color: var(--accent-blue) !important;
}

.delete-btn:hover {
  color: var(--color-danger-500) !important;
}

.note-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.note-preview {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0 0 12px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.5;
}

.note-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--text-muted);
}

.note-date {
  display: flex;
  align-items: center;
  gap: 4px;
}

.load-more {
  display: flex;
  justify-content: center;
  padding: 20px;
}

.load-more-btn {
  color: var(--accent-blue);
}

.filter-content {
  padding: 16px;
}

.filter-section {
  margin-bottom: 20px;
}

.filter-section h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 12px 0;
}

.filter-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-option {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
  background: var(--bg-item);
  transition: all 0.2s;
}

.filter-option:hover {
  background: var(--bg-item-hover);
}

.filter-option.active {
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue);
}

.option-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--tag-color, #3b82f6);
}

.filter-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

@media (max-width: 768px) {
  .note-content {
    flex-direction: column;
  }

  .note-sidebar {
    width: 100%;
  }

  .notes-grid {
    grid-template-columns: 1fr;
  }

  .search-input {
    width: 200px;
  }
}
</style>
