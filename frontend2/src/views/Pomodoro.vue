<script setup>import { ref, onMounted, onUnmounted, computed } from 'vue';
import { ElButton, ElCard, ElProgress, ElMessage, ElSelect, ElOption } from 'element-plus';
import { useUserProfile } from '../composables/useUserProfile';
import { submitPomodoro, getPomodoroStats } from '../api/todo';
const { user, fetchUserProfile } = useUserProfile();
const stats = ref({ totalDuration: 0, sessions: 0 });
const STORAGE_KEY = 'pomodoro_state';
const defaultState = {
 isRunning: false,
 timeLeft: 25 * 60,
 totalTime: 25 * 60,
 startTime: null
};
const pomodoroState = ref({ ...defaultState });
let intervalId = null;
const formattedTime = computed(() => {
 const mins = Math.floor(pomodoroState.value.timeLeft / 60);
 const secs = pomodoroState.value.timeLeft % 60;
 return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
});
const progress = computed(() => {
 return ((pomodoroState.value.totalTime - pomodoroState.value.timeLeft) / pomodoroState.value.totalTime) * 100;
});
const loadState = () => {
 try {
 const saved = localStorage.getItem(STORAGE_KEY);
 if (saved) {
 const parsed = JSON.parse(saved);
 pomodoroState.value = { ...defaultState, ...parsed };
 if (pomodoroState.value.isRunning && pomodoroState.value.startTime) {
 const elapsed = Math.floor((Date.now() - pomodoroState.value.startTime) / 1000);
 const remaining = pomodoroState.value.totalTime - elapsed;
 if (remaining <= 0) {
 pomodoroState.value.isRunning = false;
 pomodoroState.value.timeLeft = pomodoroState.value.totalTime;
 pomodoroState.value.startTime = null;
 saveState();
 ElMessage.success('🎉 上一个专注会话已完成！');
 }
 else {
 pomodoroState.value.timeLeft = remaining;
 startInterval();
 }
 }
 }
 }
 catch (e) {
 console.error('Failed to load pomodoro state:', e);
 }
};
const saveState = () => {
 try {
 localStorage.setItem(STORAGE_KEY, JSON.stringify(pomodoroState.value));
 }
 catch (e) {
 console.error('Failed to save pomodoro state:', e);
 }
};
const startInterval = () => {
 if (intervalId)
 clearInterval(intervalId);
 intervalId = setInterval(() => {
 if (pomodoroState.value.timeLeft > 0) {
 pomodoroState.value.timeLeft--;
 saveState();
 }
 else {
 stopTimer();
 handleCompletion();
 }
 }, 1000);
};
const startTimer = () => {
 if (pomodoroState.value.isRunning)
 return;
 pomodoroState.value.isRunning = true;
 pomodoroState.value.startTime = Date.now();
 startInterval();
 saveState();
};
const pauseTimer = () => {
 if (!pomodoroState.value.isRunning)
 return;
 pomodoroState.value.isRunning = false;
 if (intervalId) {
 clearInterval(intervalId);
 intervalId = null;
 }
 pomodoroState.value.startTime = null;
 saveState();
};
const stopTimer = () => {
 pomodoroState.value.isRunning = false;
 if (intervalId) {
 clearInterval(intervalId);
 intervalId = null;
 }
 pomodoroState.value.startTime = null;
 saveState();
};
const resetTimer = () => {
 stopTimer();
 pomodoroState.value.timeLeft = pomodoroState.value.totalTime;
 saveState();
};
const handleCompletion = async () => {
 const duration = Math.round(pomodoroState.value.totalTime / 60);
 ElMessage.success(`🎉 恭喜完成 ${duration} 分钟专注！`);
 if (!user.value.id) {
 return;
 }
 try {
 await submitPomodoro(user.value.id, duration);
 await loadStats();
 }
 catch (error) {
 console.error('保存专注记录失败', error);
 }
};
const loadStats = async () => {
 if (!user.value.id)
 return;
 try {
 const res = await getPomodoroStats(user.value.id);
 stats.value.sessions = Array.isArray(res) ? res.length : 0;
 stats.value.totalDuration = Array.isArray(res)
 ? res.reduce((sum, item) => sum + (item.total_duration || 0), 0)
 : 0;
 }
 catch (error) {
 console.error('获取专注统计失败', error);
 }
};
onMounted(async () => {
 await fetchUserProfile();
 await loadStats();
 loadState();
});
onUnmounted(() => {
});
</script>

<template>
  <div class="pomodoro">
    <h2>番茄钟</h2>

    <ElCard class="timer-card">
      <div class="timer-display">
        <ElProgress
          type="circle"
          :percentage="(1 - pomodoroState.timeLeft / pomodoroState.totalTime) * 100"
          :stroke-width="8"
          class="timer-progress"
        >
          <div class="timer-inner">
            <div class="timer-time">{{ formattedTime }}</div>
            <div class="timer-status">{{ pomodoroState.isRunning ? '专注中...' : '准备开始' }}</div>
          </div>
        </ElProgress>
      </div>

      <div class="timer-controls">
        <ElButton type="primary" :disabled="pomodoroState.isRunning" @click="startTimer">
          {{ pomodoroState.isRunning ? '运行中' : '开始' }}
        </ElButton>
        <ElButton type="warning" :disabled="!pomodoroState.isRunning" @click="pauseTimer">暂停</ElButton>
        <ElButton @click="resetTimer">重置</ElButton>
      </div>

      <div class="pomodoro-summary">
        <div>历史专注时长：{{ stats.totalDuration }} 分钟</div>
        <div>已完成会话：{{ stats.sessions }} 次</div>
      </div>
    </ElCard>
  </div>
</template>

<style scoped>
.pomodoro {
  padding: 0 0 20px 0;
}

h2 {
  margin: 0 0 20px 0;
  color: var(--text-primary);
}

.timer-card {
  max-width: 420px;
  margin: 0 auto;
  text-align: center;
}

.timer-display {
  margin-bottom: 30px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.timer-progress {
  width: 200px;
  height: 200px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.timer-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.timer-time {
  font-size: 28px;
  font-weight: bold;
  color: var(--text-primary);
}

.timer-status {
  font-size: 14px;
  color: var(--text-secondary);
  margin-top: 5px;
}

.timer-controls {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin-bottom: 20px;
}

.pomodoro-summary {
  color: var(--text-secondary);
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
}

:deep(.el-progress-circle) {
  display: flex;
  justify-content: center;
  align-items: center;
}

:deep(.el-progress-circle__track),
:deep(.el-progress-circle__path) {
  transform-origin: center center;
}
</style>