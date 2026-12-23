<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import VPFlyout from 'vitepress/dist/client/theme-default/components/VPFlyout.vue'
import VPNavScreenMenuGroup from 'vitepress/dist/client/theme-default/components/VPNavScreenMenuGroup.vue'
import { loadSite, useVersions } from '../versions'
import type { Version } from '../versions'

defineProps<{ screenMenu?: boolean }>()

const { site, theme } = useData()
const { open, pageIn } = useVersions()
const versions = ref<Version[][]>([])

const text = computed(() => (theme.value.version === 'next' ? 'next' : `v${theme.value.release}`))

const hrefOf = (path: string) => new URL(pageIn(path), location.origin).href

const items = computed(() =>
  versions.value.map(group => ({
    items: group.map(({ label, path }) => ({
      text: label,
      link: hrefOf(path),
      activeMatch: path === site.value.base ? '/' : undefined,
      target: '_self',
      noIcon: true,
    })),
  })))

onMounted(async () => {
  versions.value = (await loadSite())?.versions ?? []
})

function choose(event: MouseEvent) {
  const link = (event.target as Element).closest('a')
  const version = versions.value.flat().find(({ path }) => hrefOf(path) === link?.href)

  if (!version || event.ctrlKey || event.metaKey || event.shiftKey) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  if (version.path !== site.value.base) {
    open(version.path)
  }
}
</script>

<template>
  <div v-if="versions.length" class="version-menu" @click.capture="choose">
    <VPNavScreenMenuGroup v-if="screenMenu" :text="text" :items="items" />
    <VPFlyout v-else :button="text" :items="items" label="Docs version" />
  </div>
</template>

<style scoped>
.version-menu :deep(.group + .group) {
  margin-top: 8px;
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 8px;
}
</style>
