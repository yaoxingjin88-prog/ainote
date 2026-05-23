<template>
  <div class="pomodoro">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <h2>专注番茄钟</h2>
        <p>保持专注，高效工作</p>
      </div>
    </div>

    <!-- 主内容区 -->
    <div class="pomodoro-main">
      <!-- 倒计时圆环 -->
      <div class="timer-container">
        <div class="timer-ring" :class="{ active: pomodoroState.isRunning }">
          <svg viewBox="0 0 200 200" class="progress-ring">
            <defs>
              <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#60A5FA;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#22D3EE;stop-opacity:1" />
              </linearGradient>
            </defs>
            <circle
              class="progress-ring-circle-bg"
              cx="100"
              cy="100"
              r="85"
            />
            <circle
              class="progress-ring-circle"
              cx="100"
              cy="100"
              r="85"
              :stroke-dasharray="circumference"
              :stroke-dashoffset="progressOffset"
            />
          </svg>
          <div class="timer-display">
            <div class="time-text">{{ formattedTime }}</div>
            <div class="status-text">{{ pomodoroState.isRunning ? '专注中...' : '准备就绪' }}</div>
          </div>
        </div>
      </div>

      <!-- 控制按钮 -->
      <div class="control-buttons">
        <el-button
          v-if="!pomodoroState.isRunning"
          type="primary"
          size="large"
          :icon="VideoPlay"
          @click="startTimer"
        >
          开始专注
        </el-button>
        <template v-else>
          <el-button size="large" :icon="VideoPause" @click="pauseTimer">
            暂停
          </el-button>
          <el-button size="large" type="danger" :icon="RefreshLeft" @click="resetTimer">
            重置
          </el-button>
        </template>
      </div>

      <!-- 时长选择 -->
      <div class="duration-selector">
        <div class="duration-label">选择专注时长</div>
        <div class="duration-buttons">
          <el-button
            v-for="dur in durations"
            :key="dur.value"
            :type="selectedDuration === dur.value ? 'primary' : 'default'"
            :disabled="pomodoroState.isRunning"
            @click="selectDuration(dur.value)"
          >
            {{ dur.label }}
          </el-button>
        </div>
      </div>

      <!-- 统计卡片 -->
      <div class="stats-cards">
        <div class="stat-card">
          <div class="stat-icon">🍅</div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.sessions }}</div>
            <div class="stat-label">已完成会话</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">⏱️</div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.totalDuration }}分钟</div>
            <div class="stat-label">累计专注时长</div>
          </div>
        </div>
      </div>

      <!-- 历史记录 -->
      <div class="history-section">
        <div class="section-title">
          <span>专注历史记录</span>
          <span class="history-count">共 {{ history.length }} 条</span>
        </div>
        <div class="history-list">
          <div v-if="history.length === 0" class="empty-history">
            暂无记录，开始你的第一个番茄钟吧！
          </div>
          <div v-else class="history-items">
            <div v-for="item in history" :key="item.id" class="history-item">
              <div class="history-time">{{ formatDateTime(item.created_at) }}</div>
              <div class="history-duration">{{ item.duration }}分钟</div>
              <div class="history-note" v-if="item.note">{{ item.note }}</div>
              <div class="history-actions">
                <el-button type="primary" link size="small" @click="openNoteDialog(item)">备注</el-button>
                <el-button type="danger" link size="small" @click="deleteRecord(item)">删除</el-button>
              </div>
              <div class="history-dot"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 备注编辑对话框 -->
    <el-dialog v-model="showNoteDialog" title="编辑备注" width="400px">
      <el-form>
        <el-form-item>
          <el-input
            v-model="noteForm.note"
            type="textarea"
            :rows="3"
            placeholder="请输入备注内容..."
            maxlength="100"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showNoteDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSaveNote">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { VideoPlay, VideoPause, RefreshLeft } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserProfile } from '../composables/useUserProfile'
import { submitPomodoro, getPomodoroStats, getPomodoroHistory, deletePomodoroRecord, updatePomodoroNote } from '../api/todo'

const { user, fetchUserProfile } = useUserProfile()

// ==================== 番茄钟核心状态 ====================
const durations = [
  { label: '15分钟', value: 15 },
  { label: '25分钟', value: 25 },
  { label: '45分钟', value: 45 },
  { label: '60分钟', value: 60 }
]

const selectedDuration = ref(25)
const STORAGE_KEY = 'pomodoro_state'
const defaultState = {
  isRunning: false,
  timeLeft: 25 * 60,
  totalTime: 25 * 60,
  startTime: null
}
const pomodoroState = ref({ ...defaultState })
let intervalId = null

// 统计和历史
const stats = ref({ totalDuration: 0, sessions: 0 })
const history = ref([])

// 备注对话框
const showNoteDialog = ref(false)
const editingRecord = ref(null)
const noteForm = ref({ note: '' })

// ==================== 计算属性 ====================
const circumference = 2 * Math.PI * 85

const progressOffset = computed(() => {
  const progress = (pomodoroState.value.totalTime - pomodoroState.value.timeLeft) / pomodoroState.value.totalTime
  return circumference * (1 - progress)
})

const formattedTime = computed(() => {
  const mins = Math.floor(pomodoroState.value.timeLeft / 60)
  const secs = pomodoroState.value.timeLeft % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

// ==================== localStorage 持久化 ====================
const loadState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      pomodoroState.value = { ...defaultState, ...parsed }
      if (pomodoroState.value.isRunning && pomodoroState.value.startTime) {
        const elapsed = Math.floor((Date.now() - pomodoroState.value.startTime) / 1000)
        const remaining = pomodoroState.value.totalTime - elapsed
        if (remaining <= 0) {
          pomodoroState.value.isRunning = false
          pomodoroState.value.timeLeft = pomodoroState.value.totalTime
          pomodoroState.value.startTime = null
          saveState()
          ElMessage.success('上一个专注会话已完成！')
        } else {
          pomodoroState.value.timeLeft = remaining
          startInterval()
        }
      }
    }
  } catch (e) {
    console.error('Failed to load pomodoro state:', e)
  }
}

const saveState = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pomodoroState.value))
  } catch (e) {
    console.error('Failed to save pomodoro state:', e)
  }
}

// ==================== 计时器方法 ====================
const startInterval = () => {
  if (intervalId) clearInterval(intervalId)
  intervalId = setInterval(() => {
    if (pomodoroState.value.timeLeft > 0) {
      pomodoroState.value.timeLeft--
      saveState()
    } else {
      stopTimer()
      handleCompletion()
    }
  }, 1000)
}

const startTimer = () => {
  if (pomodoroState.value.isRunning) return
  pomodoroState.value.isRunning = true
  pomodoroState.value.startTime = Date.now()
  startInterval()
  saveState()
}

const pauseTimer = () => {
  if (!pomodoroState.value.isRunning) return
  pomodoroState.value.isRunning = false
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
  pomodoroState.value.startTime = null
  saveState()
}

const stopTimer = () => {
  pomodoroState.value.isRunning = false
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
  pomodoroState.value.startTime = null
  saveState()
}

const resetTimer = () => {
  stopTimer()
  pomodoroState.value.timeLeft = pomodoroState.value.totalTime
  saveState()
}

const selectDuration = (duration) => {
  if (pomodoroState.value.isRunning) return
  selectedDuration.value = duration
  pomodoroState.value.totalTime = duration * 60
  pomodoroState.value.timeLeft = duration * 60
  saveState()
}

const handleCompletion = async () => {
  const duration = Math.round(pomodoroState.value.totalTime / 60)
  ElMessage.success(`恭喜完成 ${duration} 分钟专注！`)
  if (!user?.id) return
  try {
    await submitPomodoro(user.id, duration)
    await loadStats()
    await loadHistory()
  } catch (error) {
    console.error('保存专注记录失败', error)
  }
  // 重置到下一个番茄
  pomodoroState.value.timeLeft = pomodoroState.value.totalTime
  saveState()
}

// ==================== 数据加载 ====================
const loadStats = async () => {
  if (!user?.id) return
  try {
    const res = await getPomodoroStats(user.id)
    stats.value.sessions = Array.isArray(res) ? res.length : 0
    stats.value.totalDuration = Array.isArray(res)
      ? res.reduce((sum, item) => sum + (item.total_duration || 0), 0)
      : 0
  } catch (error) {
    console.error('获取专注统计失败', error)
  }
}

const loadHistory = async () => {
  if (!user?.id) return
  try {
    const res = await getPomodoroHistory(user.id)
    history.value = Array.isArray(res) ? res : []
  } catch (error) {
    console.error('获取专注历史失败', error)
  }
}

const deleteRecord = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除这条专注记录吗？', '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await deletePomodoroRecord(row.id)
    history.value = history.value.filter(item => item.id !== row.id)
    await loadStats()
    ElMessage.success('删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const openNoteDialog = (row) => {
  editingRecord.value = row
  noteForm.value.note = row.note || ''
  showNoteDialog.value = true
}

const handleSaveNote = async () => {
  if (!editingRecord.value) return
  try {
    await updatePomodoroNote(editingRecord.value.id, noteForm.value.note)
    editingRecord.value.note = noteForm.value.note
    showNoteDialog.value = false
    ElMessage.success('备注保存成功')
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// ==================== 生命周期 ====================
onMounted(async () => {
  await fetchUserProfile()
  await loadStats()
  await loadHistory()
  loadState()
})

onUnmounted(() => {
  if (intervalId) {
    clearInterval(intervalId)
  }
})
</script>

<style scoped>
.pomodoro {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 0 0 20px 0;
}

/* ==================== 页面头部 ==================== */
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

/* ==================== 主内容区 ==================== */
.pomodoro-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding: 20px 0;
}

/* ==================== 倒计时圆环 ==================== */
.timer-container {
  display: flex;
  justify-content: center;
  align-items: center;
}

.timer-ring {
  position: relative;
  width: 280px;
  height: 280px;
  transition: all 0.3s ease;
}

.timer-ring.active {
  animation: pulse-glow 2s ease-in-out infinite;
}

.progress-ring {
  transform: rotate(-90deg);
  width: 100%;
  height: 100%;
}

.progress-ring-circle-bg {
  fill: none;
  stroke: var(--border-color);
  stroke-width: 12;
}

.progress-ring-circle {
  fill: none;
  stroke: url(#progressGradient);
  stroke-width: 12;
  stroke-linecap: round;
  transition: stroke-dashoffset 1s ease-out;
}

.timer-display {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.time-text {
  font-size: 56px;
  font-weight: 800;
  color: var(--text-primary);
  line-height: 1;
  margin-bottom: 12px;
  font-variant-numeric: tabular-nums;
}

.status-text {
  font-size: 16px;
  color: var(--text-secondary);
  font-weight: 500;
}

/* ==================== 控制按钮 ==================== */
.control-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.control-buttons .el-button {
  padding: 16px 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: var(--radius-lg);
}

/* ==================== 时长选择 ==================== */
.duration-selector {
  width: 100%;
  max-width: 480px;
}

.duration-label {
  text-align: center;
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 16px;
  font-weight: 500;
}

.duration-buttons {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.duration-buttons .el-button {
  padding: 12px 24px;
  border-radius: var(--radius-lg);
  font-weight: 500;
}

/* ==================== 统计卡片 ==================== */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  width: 100%;
  max-width: 480px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background: var(--card-bg);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  transition: var(--transition-all);
}

.stat-card:hover {
  background: var(--bg-item-hover);
  transform: translateY(-2px);
}

.stat-icon {
  font-size: 36px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.2;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
}

/* ==================== 历史记录 ==================== */
.history-section {
  width: 100%;
  max-width: 600px;
}

.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.history-count {
  font-size: 13px;
  font-weight: 400;
  color: var(--text-secondary);
}

.empty-history {
  text-align: center;
  padding: 32px;
  color: var(--text-secondary);
  font-size: 14px;
}

.history-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  background: var(--bg-item);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
}

.history-time {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 500;
  min-width: 140px;
}

.history-duration {
  font-size: 14px;
  color: var(--color-primary-400);
  font-weight: 600;
  min-width: 70px;
}

.history-note {
  flex: 1;
  font-size: 13px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-actions {
  display: flex;
  gap: 4px;
  margin-left: auto;
}

.history-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-primary-500);
  flex-shrink: 0;
}

/* ==================== 动画定义 ==================== */
@keyframes pulse-glow {
  0%, 100% {
    filter: drop-shadow(0 0 12px rgba(96, 165, 250, 0.3));
  }
  50% {
    filter: drop-shadow(0 0 24px rgba(96, 165, 250, 0.6));
  }
}

/* ==================== 移动端适配 ==================== */
@media (max-width: 768px) {
  .pomodoro-container {
    padding: 16px;
  }

  .timer-card {
    padding: 24px 20px;
  }

  .timer-display {
    font-size: 56px;
  }

  .timer-status {
    font-size: 14px;
  }

  .timer-controls {
    gap: 12px;
  }

  .control-btn {
    min-width: 100px;
    padding: 10px 20px;
    font-size: 14px;
  }

  .mode-tabs {
    gap: 8px;
  }

  .mode-tab {
    padding: 8px 16px;
    font-size: 13px;
  }

  .stats-row {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .stat-card {
    padding: 16px;
  }

  .stat-value {
    font-size: 24px;
  }

  .history-section {
    padding: 16px;
  }

  .history-list {
    max-height: 300px;
  }

  .history-item {
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px 16px;
  }

  .history-time {
    min-width: auto;
    font-size: 13px;
  }

  .history-duration {
    min-width: auto;
    font-size: 13px;
  }

  .history-note {
    width: 100%;
    order: 3;
    margin-top: 4px;
  }

  .history-actions {
    margin-left: 0;
    order: 2;
  }
}

@media (max-width: 480px) {
  .timer-display {
    font-size: 48px;
  }

  .mode-tabs {
    flex-wrap: wrap;
    justify-content: center;
  }

  .mode-tab {
    flex: 1;
    min-width: 80px;
    text-align: center;
  }

  .stats-row {
    grid-template-columns: 1fr;
  }

  .timer-controls {
    flex-direction: column;
    width: 100%;
  }

  .control-btn {
    width: 100%;
    max-width: 200px;
  }
}
</style>
