<script setup lang="ts">
defineProps<{
  color: string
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
    <span class="value" :style="{ background: color }">{{ value }}</span>
  </a>
</template>

<style scoped>
.nav-badge {
  display: inline-flex;
  flex-shrink: 0;
  height: 28px;
  margin-left: 15px;
  font-size: 10px;
  letter-spacing: 1px;
  line-height: 28px;
  text-transform: uppercase;
  white-space: nowrap;
}

.label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  background: #414559;
  color: #fff;
}

.label svg {
  width: 14px;
  height: 14px;
  fill: #c6d0f5;
}

.value {
  padding: 0 10px;
  color: #303446;
  font-weight: 700;
}

@media (max-width: 899px) {
  .nav-badge {
    display: none;
  }
}
</style>
