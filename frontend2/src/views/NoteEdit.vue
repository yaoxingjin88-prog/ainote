<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { noteApi } from '../api/notes'
import { useTheme } from '../stores/theme'
import { Download, List, Link, Picture, CollectionTag, Close, Plus, Document } from '@element-plus/icons-vue'

const { autoSave, lineNumbers, wordWrap } = useTheme()

const route = useRoute()
const router = useRouter()

const noteId = ref(route.params.id)
const isEdit = ref(!!noteId.value)

const form = ref({
  title: '',
  content: '',
  content_type: 'markdown',
  category_id: 0,
  tags: []
})

const originalForm = ref(null)
const hasUnsavedChanges = ref(false)

const loading = ref(false)
const autoSaveTimer = ref(null)
const lastSavedTime = ref(null)
const showPreview = ref(false)
const showTagModal = ref(false)
const newTagName = ref('')
const newTagColor = ref('#3b82f6')
const availableTags = ref([])

const toolbarItems = [
  { icon: List, action: 'insertList', title: '列表', data: 'unordered' },
  { type: 'divider' },
  { icon: Link, action: 'insertLink', title: '链接' },
  { icon: Picture, action: 'insertImage', title: '图片' }
]

const fetchNote = async () => {
  if (!noteId.value) {
    originalForm.value = JSON.stringify(form.value)
    return
  }

  loading.value = true
  try {
    const data = await noteApi.getNoteById(noteId.value)
    form.value = {
      title: data.title,
      content: data.content || '',
      content_type: data.content_type || 'markdown',
      category_id: data.category_id || 0,
      tags: data.tags || []
    }
    originalForm.value = JSON.stringify(form.value)
  } catch (error) {
    ElMessage.error('获取笔记失败')
    router.push('/notes')
  } finally {
    loading.value = false
  }
}

const fetchTags = async () => {
  try {
    availableTags.value = await noteApi.getTags()
  } catch (error) {
    console.error('获取标签失败:', error)
  }
}

const handleAutoSave = () => {
  if (!autoSave.value) return
  if (autoSaveTimer.value) {
    clearTimeout(autoSaveTimer.value)
  }
  autoSaveTimer.value = setTimeout(async () => {
    await saveNote('auto')
  }, 3000)
}

const saveNote = async (type = 'manual') => {
  if (!form.value.title.trim()) {
    if (type === 'manual') ElMessage.warning('请输入标题')
    return
  }

  const wasEditing = isEdit.value

  try {
    if (wasEditing) {
      await noteApi.updateNote(noteId.value, form.value)
      lastSavedTime.value = new Date()
      originalForm.value = JSON.stringify(form.value)
      hasUnsavedChanges.value = false
      if (type === 'manual') ElMessage.success('保存成功')
      else ElMessage.info('已自动保存', { duration: 1500 })
    } else {
      const result = await noteApi.createNote(form.value)
      noteId.value = result.id
      isEdit.value = true
      lastSavedTime.value = new Date()
      originalForm.value = JSON.stringify(form.value)
      hasUnsavedChanges.value = false
      if (type === 'manual') {
        ElMessage.success({ message: '创建成功', duration: 2000 })
      } else {
        ElMessage.info({ message: '已自动保存', duration: 1500 })
      }
      router.replace(`/notes/edit/${result.id}`)
    }
  } catch (error) {
    if (type === 'manual') {
      ElMessage.error('保存失败')
    }
  }
}

const handleToolbarClick = (item) => {
  const textarea = document.querySelector('.editor-textarea')
  if (!textarea) return

  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selectedText = form.value.content.substring(start, end)

  let newText = ''
  let newCursorPos = start

  switch (item.action) {
    case 'insertList':
      newText = `- ${selectedText || '列表项'}\n`
      newCursorPos = start + 2 + (selectedText.length || 3)
      break
    case 'insertLink':
      newText = `[${selectedText || '链接文本'}](https://)`
      newCursorPos = start + 1 + (selectedText.length || 4) + 2
      break
    case 'insertImage':
      newText = `![${selectedText || '图片描述'}](https://)`
      newCursorPos = start + 2 + (selectedText.length || 4) + 2
      break
  }

  if (newText) {
    form.value.content = form.value.content.substring(0, start) + newText + form.value.content.substring(end)
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(newCursorPos, newCursorPos)
    }, 0)
  }
}

const addTag = (tag) => {
  if (!tag) return
  if (!form.value.tags.find(t => t.id === tag?.id)) {
    form.value.tags.push(tag)
  }
}

const removeTag = (tagId) => {
  if (!tagId) return
  form.value.tags = form.value.tags.filter(t => t.id !== tagId)
}

const createNewTag = async () => {
  if (!newTagName.value.trim()) return

  try {
    const result = await noteApi.createTag({
      name: newTagName.value.trim(),
      color: newTagColor.value
    })
    form.value.tags.push(result)
    availableTags.value.push(result)
    newTagName.value = ''
    ElMessage.success('标签创建成功')
  } catch (error) {
    ElMessage.error('创建标签失败')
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

// 计算内容行数
const contentLineCount = computed(() => {
  if (!form.value.content) return 1
  return form.value.content.split('\n').length
})

// 同步行号滚动
const syncLineNumbersScroll = (e) => {
  const lineNumbersEl = e.target.previousElementSibling
  if (lineNumbersEl && lineNumbersEl.classList.contains('line-numbers')) {
    lineNumbersEl.scrollTop = e.target.scrollTop
  }
}

const goBack = async () => {
  if (hasUnsavedChanges.value) {
    try {
      await ElMessageBox.confirm(
        '您有未保存的更改，确定要离开吗？',
        '提示',
        {
          confirmButtonText: '离开',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
      router.push('/notes')
    } catch {
      // 用户取消，留在当前页面
    }
  } else {
    router.push('/notes')
  }
}

const checkUnsavedChanges = () => {
  if (originalForm.value) {
    hasUnsavedChanges.value = JSON.stringify(form.value) !== originalForm.value
  }
}

const handleBeforeUnload = (e) => {
  if (hasUnsavedChanges.value) {
    e.preventDefault()
    e.returnValue = '您有未保存的更改，确定要离开吗？'
    return e.returnValue
  }
}

watch(() => form.value.content, () => {
  checkUnsavedChanges()
  handleAutoSave()
})

watch(() => form.value.title, () => {
  checkUnsavedChanges()
  handleAutoSave()
})

watch(() => form.value.tags, () => {
  checkUnsavedChanges()
  handleAutoSave()
}, { deep: true })

onBeforeRouteLeave((to, from, next) => {
  if (hasUnsavedChanges.value) {
    ElMessageBox.confirm(
      '您有未保存的更改，确定要离开吗？',
      '提示',
      {
        confirmButtonText: '离开',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
      .then(() => next())
      .catch(() => next(false))
  } else {
    next()
  }
})

onMounted(() => {
  fetchNote()
  fetchTags()
  window.addEventListener('beforeunload', handleBeforeUnload)
})

onUnmounted(() => {
  if (autoSaveTimer.value) {
    clearTimeout(autoSaveTimer.value)
  }
  window.removeEventListener('beforeunload', handleBeforeUnload)
})
</script>

<template>
  <div class="note-edit">
    <div class="edit-header">
      <div class="header-left">
        <el-button type="text" :icon="Close" class="back-btn" @click="goBack">返回</el-button>
        <h1>{{ isEdit ? '编辑笔记' : '新建笔记' }}</h1>
        <span v-if="lastSavedTime" class="save-time">
          上次保存: {{ lastSavedTime.toLocaleTimeString() }}
        </span>
      </div>
      <div class="header-actions">
        <el-button
          :icon="Document"
          :class="['preview-btn', { active: showPreview }]"
          @click="showPreview = !showPreview"
        >
          预览
        </el-button>
        <el-button
          type="primary"
          :icon="Download"
          :loading="loading"
          @click="saveNote"
        >
          {{ isEdit ? '保存' : '创建' }}
        </el-button>
      </div>
    </div>

    <div class="edit-content">
      <aside class="edit-sidebar">
        <div class="sidebar-section">
          <h3 class="section-title">
            <el-icon :size="16"><CollectionTag /></el-icon>
            标签
          </h3>
          <div class="selected-tags">
            <div
              v-for="tag in form.tags"
              :key="tag?.id"
              v-show="tag"
              class="selected-tag"
            >
              <span class="tag-color" :style="{ backgroundColor: tag?.color }"></span>
              <span>{{ tag?.name }}</span>
              <el-button
                :icon="Close"
                circle
                size="small"
                class="remove-tag-btn"
                @click="removeTag(tag?.id)"
              />
            </div>
          </div>
          <el-button
            type="text"
            :icon="Plus"
            class="add-tag-btn"
            @click="showTagModal = true"
          >
            添加标签
          </el-button>
        </div>
      </aside>

      <main class="editor-area">
        <el-input
          v-model="form.title"
          placeholder="输入笔记标题..."
          class="title-input"
        />

        <div class="toolbar">
          <template v-for="(item, index) in toolbarItems" :key="index">
            <el-divider v-if="item.type === 'divider'" direction="vertical" />
            <el-button
              v-else
              circle
              :icon="item.icon"
              class="toolbar-btn"
              :title="item.title"
              @click="handleToolbarClick(item)"
            />
          </template>
        </div>

        <div class="editor-container">
          <div v-if="lineNumbers" class="line-numbers">
            <div
              v-for="n in contentLineCount"
              :key="n"
              class="line-number"
            >{{ n }}</div>
          </div>
          <textarea
            v-model="form.content"
            placeholder="开始编写笔记...&#10;&#10;支持 Markdown 语法&#10;&#10;# 标题&#10;**粗体** *斜体*&#10;- 列表&#10;> 引用"
            class="editor-textarea"
            :class="{ 'with-line-numbers': lineNumbers, 'wrap-enabled': wordWrap }"
            :wrap="wordWrap ? 'soft' : 'off'"
            @scroll="syncLineNumbersScroll"
          />

          <div
            v-if="showPreview"
            class="preview-panel"
            v-html="formatMarkdown(form.content)"
          />
        </div>
      </main>
    </div>

    <el-dialog
      v-model="showTagModal"
      title="选择或创建标签"
      width="400px"
    >
      <div class="tag-modal-content">
        <div class="existing-tags">
          <h4>已有标签</h4>
          <div class="tag-grid">
            <div
              v-for="tag in availableTags"
              :key="tag?.id"
              v-show="tag"
              :class="['tag-option', { selected: form.tags.find(t => t.id === tag?.id) }]"
              :style="{ '--tag-color': tag?.color }"
              @click="addTag(tag)"
            >
              <span class="tag-dot"></span>
              <span>{{ tag?.name }}</span>
            </div>
          </div>
        </div>

        <div class="new-tag">
          <h4>创建新标签</h4>
          <el-input
            v-model="newTagName"
            placeholder="标签名称"
            class="tag-input"
          />
          <div class="color-picker">
            <span>颜色:</span>
            <input
              type="color"
              v-model="newTagColor"
              class="color-input"
            />
          </div>
          <el-button
            type="primary"
            class="create-tag-btn"
            @click="createNewTag"
            :disabled="!newTagName.trim()"
          >
            创建
          </el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.note-edit {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-left h1 {
  font-size: 16px;
  font-weight: 600;
  margin: 0;
  color: var(--text-primary);
}

.back-btn {
  color: var(--accent-blue);
}

.save-time {
  font-size: 12px;
  color: var(--text-muted);
}

.header-actions {
  display: flex;
  gap: 8px;
}

.preview-btn.active {
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue);
}

.edit-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.edit-sidebar {
  width: 220px;
  flex-shrink: 0;
  padding: 16px;
  background: var(--card-bg);
  border-right: 1px solid var(--border-color);
  overflow-y: auto;
}

.sidebar-section {
  margin-bottom: 20px;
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

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.selected-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: var(--bg-item);
  border-radius: 20px;
  font-size: 12px;
  color: var(--text-secondary);
}

.tag-color {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.remove-tag-btn {
  padding: 2px !important;
  color: var(--text-muted) !important;
}

.remove-tag-btn:hover {
  color: var(--color-danger-500) !important;
}

.add-tag-btn {
  color: var(--accent-blue);
  padding: 0;
}

.editor-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px;
  overflow: hidden;
}

.title-input {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 12px;
}

.title-input :deep(.el-input__inner) {
  font-size: 18px;
  font-weight: 600;
  border: none;
  box-shadow: none;
  background: transparent;
  padding: 0;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  background: var(--card-bg);
  border-radius: 8px;
  border: 1px solid var(--border-color);
  margin-bottom: 12px;
}

.toolbar-btn {
  background: transparent !important;
  border: none !important;
  color: var(--text-secondary) !important;
}

.toolbar-btn:hover {
  color: var(--text-primary) !important;
  background: var(--bg-item-hover) !important;
}

.editor-container {
  flex: 1;
  display: flex;
  gap: 0;
  overflow: hidden;
  position: relative;
}

.line-numbers {
  width: 48px;
  padding: 16px 8px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-right: none;
  border-radius: 8px 0 0 8px;
  overflow: hidden;
  text-align: right;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-muted);
  user-select: none;
}

.line-number {
  height: calc(14px * 1.6);
}

.editor-textarea {
  flex: 1;
  padding: 16px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  resize: none;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-primary);
  outline: none;
}

.editor-textarea.with-line-numbers {
  border-radius: 0 8px 8px 0;
  border-left: none;
}

.editor-textarea:focus {
  border-color: var(--color-primary-500);
}

.editor-textarea.with-line-numbers:focus {
  border-left: 1px solid var(--color-primary-500);
}

.editor-textarea::placeholder {
  color: var(--text-muted);
}

.editor-textarea.wrap-enabled {
  white-space: pre-wrap;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

.editor-textarea:not(.wrap-enabled) {
  white-space: pre;
  overflow-x: auto;
}

.preview-panel {
  flex: 1;
  padding: 16px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow-y: auto;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-primary);
}

.preview-panel :deep(h1) {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 16px 0;
}

.preview-panel :deep(h2) {
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 14px 0;
}

.preview-panel :deep(h3) {
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 12px 0;
}

.preview-panel :deep(strong) {
  font-weight: 600;
}

.preview-panel :deep(em) {
  font-style: italic;
}

.preview-panel :deep(u) {
  text-decoration: underline;
}

.preview-panel :deep(code) {
  padding: 2px 6px;
  background: var(--bg-item);
  border-radius: 4px;
  font-family: monospace;
  font-size: 13px;
}

.preview-panel :deep(pre) {
  padding: 12px;
  background: var(--bg-item);
  border-radius: 8px;
  overflow-x: auto;
  margin: 12px 0;
}

.preview-panel :deep(blockquote) {
  padding-left: 12px;
  border-left: 3px solid var(--accent-blue);
  color: var(--text-secondary);
  margin: 12px 0;
}

.preview-panel :deep(ul),
.preview-panel :deep(ol) {
  padding-left: 24px;
  margin: 8px 0;
}

.preview-panel :deep(li) {
  margin: 4px 0;
}

.preview-panel :deep(a) {
  color: var(--accent-blue);
  text-decoration: underline;
}

.preview-panel :deep(img) {
  max-width: 100%;
  border-radius: 8px;
}

.tag-modal-content {
  padding: 8px;
}

.existing-tags {
  margin-bottom: 20px;
}

.existing-tags h4,
.new-tag h4 {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 12px 0;
}

.tag-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-option {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  background: var(--bg-item);
  border-radius: 20px;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.tag-option:hover {
  background: var(--bg-item-hover);
}

.tag-option.selected {
  background: rgba(59, 130, 246, 0.1);
  color: var(--accent-blue);
}

.tag-option .tag-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--tag-color, #3b82f6);
}

.new-tag {
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

.tag-input {
  margin-bottom: 12px;
}

.color-picker {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--text-secondary);
}

.color-input {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.create-tag-btn {
  width: 100%;
}

@media (max-width: 768px) {
  .edit-content {
    flex-direction: column;
  }

  .edit-sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--border-color);
    padding: 12px 16px;
  }

  .editor-container {
    flex-direction: column;
  }

  .editor-textarea,
  .preview-panel {
    min-height: 300px;
  }
}
</style>
