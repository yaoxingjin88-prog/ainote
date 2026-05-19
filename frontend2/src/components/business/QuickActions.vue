<script setup>
const props = defineProps({
  actions: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['click'])
</script>

<template>
  <div class="quick-actions">
    <div
      v-for="action in actions"
      :key="action.key"
      class="action-item"
      @click="emit('click', action.key)"
    >
      <div class="action-icon">
        <el-icon :size="18">
          <component :is="action.icon" />
        </el-icon>
      </div>
      <span>{{ action.label }}</span>
    </div>
  </div>
</template>

<style scoped>
.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-3);
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-4) var(--space-3);
  border-radius: var(--radius-lg);
  background: var(--bg-item);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: var(--transition-all);
  gap: var(--space-2);
}

.action-item:hover {
  background: var(--bg-item-hover);
  border-color: var(--border-color-hover);
  transform: translateY(-2px);
}

.action-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  background: rgba(59, 130, 246, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary-500);
}

.action-item span {
  font-size: var(--text-sm);
  color: var(--text-primary);
}

@media (max-width: 640px) {
  .quick-actions {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
