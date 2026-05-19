import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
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
 pomodoroState.value.timeLeft = Math.max(0, pomodoroState.value.totalTime - elapsed);
 if (pomodoroState.value.timeLeft <= 0) {
 pomodoroState.value.isRunning = false;
 pomodoroState.value.timeLeft = pomodoroState.value.totalTime;
 localStorage.setItem(STORAGE_KEY, JSON.stringify(pomodoroState.value));
 }
 else {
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
 const event = new CustomEvent('pomodoro-completed', {
 detail: { duration: pomodoroState.value.totalTime }
 });
 window.dispatchEvent(event);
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
const resetTimer = () => {
 pomodoroState.value.isRunning = false;
 pomodoroState.value.timeLeft = pomodoroState.value.totalTime;
 pomodoroState.value.startTime = null;
 if (intervalId) {
 clearInterval(intervalId);
 intervalId = null;
 }
 saveState();
};
const setTimerDuration = (minutes) => {
 const wasRunning = pomodoroState.value.isRunning;
 if (wasRunning)
 pauseTimer();
 pomodoroState.value.totalTime = minutes * 60;
 pomodoroState.value.timeLeft = minutes * 60;
 if (wasRunning)
 startTimer();
 saveState();
};
watch(pomodoroState, saveState, { deep: true });
onMounted(() => {
 loadState();
});
onUnmounted(() => {
 if (intervalId) {
 clearInterval(intervalId);
 }
});
export function usePomodoro() {
 return {
 isRunning: computed(() => pomodoroState.value.isRunning),
 timeLeft: computed(() => pomodoroState.value.timeLeft),
 totalTime: computed(() => pomodoroState.value.totalTime),
 formattedTime,
 progress,
 startTimer,
 pauseTimer,
 resetTimer,
 setTimerDuration
 };
}