<script setup>
const props = defineProps({
  percentage: { type: Number, default: 0 },
  used: { type: String, default: '0 GB' },
  total: { type: String, default: '0 GB' }
})
</script>

<template>
  <div class="storage-content">
    <div class="storage-chart">
      <div class="storage-circle" :style="{ background: `conic-gradient(var(--color-primary-500) 0% ${percentage}%, var(--border-color) ${percentage}% 100%)` }">
        <span class="storage-percent">{{ percentage }}%</span>
      </div>
    </div>
    <div class="storage-stats">
      <div class="storage-row">
        <span class="dot dot--used"></span>
        <span class="label">已使用</span>
        <span class="value">{{ used }}</span>
      </div>
      <div class="storage-row">
        <span class="dot dot--free"></span>
        <span class="label">剩余空间</span>
        <span class="value">{{ total }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.storage-content {
  display: flex;
  align-items: center;
  gap: var(--space-5);
}

.storage-chart {
  flex-shrink: 0;
}

.storage-circle {
  width: 70px;
  height: 70px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.storage-circle::before {
  content: '';
  position: absolute;
  width: 54px;
  height: 54px;
  border-radius: var(--radius-full);
  background: var(--bg-card);
}

.storage-percent {
  position: relative;
  font-size: var(--text-2xl);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
}

.storage-stats {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.storage-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-base);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
}

.dot--used { background: var(--color-primary-500); }
.dot--free { background: var(--border-color); }

.label {
  color: var(--text-tertiary);
  flex: 1;
}

.value {
  color: var(--text-primary);
  font-weight: var(--font-medium);
}
</style>
