<script setup>
const props = defineProps({
  strength: { type: Number, default: 0 }
})
</script>

<template>
  <div class="strength-bar">
    <div
      v-for="i in 3"
      :key="i"
      class="strength-segment"
      :class="{
        active: strength >= i,
        weak: strength >= 1 && i === 1,
        medium: strength >= 2 && i === 2,
        strong: strength >= 3 && i === 3
      }"
    />
  </div>
</template>

<style scoped>
.strength-bar {
  display: flex;
  gap: var(--space-1);
  margin-top: var(--space-2);
}

.strength-segment {
  flex: 1;
  height: 4px;
  border-radius: var(--radius-sm);
  background: var(--border-color);
  transition: var(--transition-colors);
}

.strength-segment.active.weak { background: var(--color-danger-500); }
.strength-segment.active.medium { background: var(--color-warning-500); }
.strength-segment.active.strong { background: var(--color-success-500); }
</style>
