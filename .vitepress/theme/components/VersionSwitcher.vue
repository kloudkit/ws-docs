<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useData } from 'vitepress'

interface Version {
  label: string
  path: string
}

const { page, site } = useData()
const versions = ref<Version[]>([])

onMounted(async () => {
  const response = await fetch('/versions.json', { cache: 'no-cache' }).catch(() => null)

  if (response?.ok) {
    versions.value = await response.json().catch(() => [])
  }
})

async function open(event: Event) {
  const root = (event.target as HTMLSelectElement).value
  const path = page.value.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
  const response = await fetch(root + path, { method: 'HEAD' }).catch(() => null)

  location.href = response?.ok ? root + path + location.hash : root
}
</script>

<template>
  <select
    v-if="versions.length"
    class="version-switcher"
    aria-label="Docs version"
    :value="site.base"
    @change="open"
  >
    <option v-for="{ label, path } in versions" :key="path" :value="path">{{ label }}</option>
  </select>
</template>

<style scoped>
.version-switcher {
  margin-left: 15px;
  padding: 3px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
}
</style>
