<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { noteApi } from '../api/notes'
import { ArrowLeft, Star, Edit, Delete, Calendar, CollectionTag } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

const noteId = ref(route.params.id)
const note = ref(null)
const loading = ref(true)

const fetchNote = async () => {
  loading.value = true
  try {
    const data = await noteApi.getNoteById(noteId.value)
    note.value = data
  } catch (error) {
    ElMessage.error('获取笔记失败')
    router.push('/notes')
  } finally {
    loading.value = false
  }
}

const toggleFavorite = async () => {
  if (!note.value) return
  try {
    const data = await noteApi.toggleFavorite(note.value.id)
    note.value.isFavorite = data.isFavorite
    ElMessage.success(data.message)
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

const deleteNote = async () => {
  if (!note.value) return
  try {
    await ElMessageBox.confirm('确定要删除这条笔记吗？', '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await noteApi.deleteNote(note.value.id)
    ElMessage.success('已移入回收站')
    router.push('/notes')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const formatMarkdown = (text) => {
  if (!text) return ''

  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>')

  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')
  html = html.replace(/__(.+?)__/g, '<u>$1</u>')

  html = html.replace(/`(.+?)`/g, '<code>$1</code>')
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')

  html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')

  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>')
  html = html.replace(/(<li>.+<\/li>)/gs, '<ul>$1</ul>')

  html = html.replace(/!\[(.+?)\]\((.+?)\)/g, '<img src="$2" alt="$1" />')
  html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>')

  html = html.replace(/\n/g, '<br>')

  return html
}

const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const goBack = () => {
  router.push('/notes')
}

const editNote = () => {
  router.push(`/notes/edit/${note.value.id}`)
}

onMounted(() => {
  fetchNote()
})
</script>

<template>
  <div class="note-detail">
    <div v-if="loading" class="loading-state">
      <el-loading />
    </div>

    <div v-else-if="note" class="detail-content">
      <header class="detail-header">
        <div class="header-left">
          <el-button
            type="text"
            :icon="ArrowLeft"
            class="back-btn"
            @click="goBack"
          >
            返回
          </el-button>
        </div>

        <div class="header-actions">
          <el-button
            :icon="Edit"
            circle
            class="action-btn"
            title="编辑"
            @click="editNote"
          />
          <el-button
            :icon="Delete"
            circle
            class="action-btn delete-btn"
            title="删除"
            @click="deleteNote"
          />
        </div>
      </header>

      <article class="note-article">
        <div class="article-header">
          <h1 class="article-title">{{ note.title }}</h1>

          <div class="article-meta">
            <span class="meta-item">
              <el-icon :size="14"><Calendar /></el-icon>
              {{ formatDate(note.updated_at) }}
            </span>

            <div class="tag-list">
              <span
                v-for="tag in note.tags"
                :key="tag?.id"
                v-show="tag"
                class="note-tag"
                :style="{ backgroundColor: tag?.color + '20', color: tag?.color }"
              >
                <el-icon :size="12"><CollectionTag /></el-icon>
                {{ tag?.name }}
              </span>
            </div>
          </div>

          <div class="quick-actions">
            <el-button
              :icon="Star"
              :class="['action-btn', { active: note.isFavorite }]"
              @click="toggleFavorite"
            >
              {{ note.isFavorite ? '已收藏' : '收藏' }}
            </el-button>
          </div>
        </div>

        <div class="article-content" v-html="formatMarkdown(note.content)" />
      </article>
    </div>

    <div v-else class="empty-state">
      <p>笔记不存在</p>
      <el-button type="primary" @click="goBack">返回列表</el-button>
    </div>
  </div>
</template>

<style scoped>
.note-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.loading-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
}

.back-btn {
  color: var(--accent-blue);
  padding: 8px 16px;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  background: transparent !important;
  border: none !important;
  color: var(--text-secondary) !important;
}

.action-btn:hover {
  color: var(--text-primary) !important;
}

.action-btn.active {
  color: var(--color-warning-500) !important;
}

.delete-btn:hover {
  color: var(--color-danger-500) !important;
}

.note-article {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.article-header {
  margin-bottom: 24px;
}

.article-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 16px 0;
  line-height: 1.3;
}

.article-meta {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-muted);
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.note-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
}

.quick-actions {
  display: flex;
  gap: 8px;
}

.quick-actions .action-btn {
  padding: 8px 16px;
  border-radius: 8px;
  background: var(--bg-item) !important;
}

.quick-actions .action-btn.active {
  background: rgba(59, 130, 246, 0.1) !important;
}

.article-content {
  font-size: 15px;
  line-height: 1.8;
  color: var(--text-primary);
}

.article-content :deep(h1) {
  font-size: 28px;
  font-weight: 700;
  margin: 24px 0 16px 0;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-color);
}

.article-content :deep(h2) {
  font-size: 22px;
  font-weight: 600;
  margin: 20px 0 14px 0;
}

.article-content :deep(h3) {
  font-size: 18px;
  font-weight: 600;
  margin: 18px 0 12px 0;
}

.article-content :deep(strong) {
  font-weight: 600;
}

.article-content :deep(em) {
  font-style: italic;
}

.article-content :deep(u) {
  text-decoration: underline;
}

.article-content :deep(code) {
  padding: 2px 6px;
  background: var(--bg-item);
  border-radius: 4px;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 14px;
}

.article-content :deep(pre) {
  padding: 16px;
  background: var(--bg-item);
  border-radius: 8px;
  overflow-x: auto;
  margin: 16px 0;
}

.article-content :deep(pre code) {
  padding: 0;
  background: transparent;
}

.article-content :deep(blockquote) {
  padding: 12px 16px;
  margin: 16px 0;
  background: var(--bg-item);
  border-left: 4px solid var(--accent-blue);
  color: var(--text-secondary);
  border-radius: 0 8px 8px 0;
}

.article-content :deep(ul),
.article-content :deep(ol) {
  padding-left: 28px;
  margin: 12px 0;
}

.article-content :deep(li) {
  margin: 6px 0;
}

.article-content :deep(a) {
  color: var(--accent-blue);
  text-decoration: underline;
}

.article-content :deep(img) {
  max-width: 100%;
  border-radius: 8px;
  margin: 12px 0;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.empty-state p {
  margin-bottom: 16px;
}

@media (max-width: 768px) {
  .note-article {
    padding: 16px;
  }

  .article-title {
    font-size: 20px;
  }

  .article-content :deep(h1) {
    font-size: 22px;
  }

  .article-content :deep(h2) {
    font-size: 18px;
  }

  .article-content :deep(h3) {
    font-size: 16px;
  }
}
</style>
