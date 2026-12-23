<script setup lang="ts">
import { useData } from 'vitepress'

const { theme } = useData()
</script>

<template>
  <div v-if="theme.version === 'next'" class="next-banner">
    These docs describe the next release.
    <a href="/" target="_self">Read the stable docs</a>
  </div>
</template>

<style scoped>
.next-banner {
  margin-bottom: 24px;
  padding: 8px 16px;
  border-radius: 8px;
  background: var(--vp-c-warning-soft);
  font-size: 14px;
}

.next-banner.home {
  margin-bottom: 0;
  border-radius: 0;
  text-align: center;
}

.next-banner a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
</style>
