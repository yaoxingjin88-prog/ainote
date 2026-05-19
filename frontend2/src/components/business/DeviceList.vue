<script setup>
import { Monitor, Iphone } from '@element-plus/icons-vue'

const props = defineProps({
  devices: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['logout'])
</script>

<template>
  <div class="device-list">
    <div
      v-for="device in devices"
      :key="device.id"
      class="device-item"
      :class="{ 'device-item--current': device.isCurrent }"
    >
      <div class="device-info">
        <el-icon :size="20" :color="device.isCurrent ? 'var(--color-primary-400)' : 'var(--text-tertiary)'">
          <Monitor v-if="device.type === 'desktop'" />
          <Iphone v-else />
        </el-icon>
        <div>
          <p class="device-name">{{ device.name }}</p>
          <p class="device-time">{{ device.location }} · {{ device.time }}</p>
        </div>
      </div>
      <el-tag v-if="device.isCurrent" type="primary" effect="dark" size="small">本机</el-tag>
      <el-button v-else link type="danger" size="small" @click="emit('logout', device.id)">
        下线
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.device-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.device-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--bg-item);
  border: 1px solid var(--border-color);
  transition: var(--transition-colors);
}

.device-item:hover {
  background: var(--bg-item-hover);
}

.device-item--current {
  background: var(--bg-item-active);
  border-color: rgba(59, 130, 246, 0.1);
}

.device-info {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.device-name {
  font-size: var(--text-base);
  color: var(--text-primary);
}

.device-time {
  font-size: var(--text-xs);
  color: var(--text-tertiary);
}
</style>
