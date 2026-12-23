<script setup lang="ts">
defineProps<{
  icon: string
  label: string
  link: string
  value: string
}>()
</script>

<template>
  <a class="nav-badge" :href="link">
    <span class="label">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icon" /></svg>
      {{ label }}
    </span>
    <span class="value">{{ value }}</span>
  </a>
</template>

<style scoped>
.nav-badge {
  display: inline-flex;
  flex-shrink: 0;
  height: 32px;
  margin-left: 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: hidden;
  background: var(--vp-c-bg-alt);
  font-size: 13px;
  font-weight: 500;
  line-height: 30px;
  white-space: nowrap;
  transition: border-color 0.25s;
}

.nav-badge:hover {
  border-color: var(--vp-c-brand-1);
}

.label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  color: var(--vp-c-text-1);
}

.label svg {
  width: 16px;
  height: 16px;
  fill: var(--vp-c-text-2);
}

.value {
  padding: 0 10px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

@media (max-width: 899px) {
  .nav-badge {
    display: none;
  }
}
</style>
