<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import VPFlyout from 'vitepress/dist/client/theme-default/components/VPFlyout.vue'
import VPNavScreenMenuGroup from 'vitepress/dist/client/theme-default/components/VPNavScreenMenuGroup.vue'
import { useVersions } from '../versions'
import type { Version } from '../versions'

defineProps<{ screenMenu?: boolean }>()

const { site, theme } = useData()
const { load, open, pageIn } = useVersions()
const versions = ref<Version[]>([])

const text = computed(() => (theme.value.version === 'next' ? 'next' : `v${theme.value.release}`))

const items = computed(() => [
  ...versions.value.map(({ label, path }) => ({
    text: label,
    link: new URL(pageIn(path), location.origin).href,
    activeMatch: path === site.value.base ? '/' : undefined,
    target: '_self',
    noIcon: true,
  })),
  {
    text: 'Docker Image',
    link: 'https://github.com/orgs/kloudkit/packages/container/package/workspace',
  },
])

onMounted(async () => {
  versions.value = await load()
})

function choose(event: MouseEvent) {
  const link = (event.target as Element).closest('a')
  const index = items.value.findIndex(item => item.link === link?.href)
  const version = versions.value[index]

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
  <div class="version-menu" @click.capture="choose">
    <VPNavScreenMenuGroup v-if="screenMenu" :text="text" :items="items" />
    <VPFlyout v-else :button="text" :items="items" label="Docs version" />
  </div>
</template>
