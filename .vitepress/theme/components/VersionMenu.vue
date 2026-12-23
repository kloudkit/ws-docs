<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import VPFlyout from 'vitepress/dist/client/theme-default/components/VPFlyout.vue'
import VPNavScreenMenuGroup from 'vitepress/dist/client/theme-default/components/VPNavScreenMenuGroup.vue'
import { useSite, useVersionLink } from '../versions'

defineProps<{ screenMenu?: boolean }>()

const { site: { value: { base } }, theme } = useData()
const site = useSite()
const linkTo = useVersionLink()

const text = computed(() => (theme.value.version === 'next' ? 'next' : `v${theme.value.release}`))

const items = computed(() =>
  site.value?.versions.map(group => ({
    items: group.map(version => ({
      text: version.label,
      link: linkTo(version),
      activeMatch: version.path === base ? '/' : undefined,
      target: '_self',
      rel: '',
      noIcon: true,
    })),
  })))
</script>

<template>
  <div v-if="items" class="version-menu">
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
