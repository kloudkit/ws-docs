<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { useSite, useVersionLink } from '../versions'

const { theme } = useData()
const site = useSite()
const linkTo = useVersionLink()

const described = computed(() =>
  theme.value.version === 'next' ? 'the next release' : `${theme.value.version}, an older release`)

const stable = computed(() => {
  const version = site.value?.versions.flat().find(({ path }) => path === '/')

  return version ? linkTo(version) : '/'
})
</script>

<template>
  <div v-if="theme.version !== 'stable'" class="version-notice" role="note">
    These docs describe {{ described }}.
    <a :href="stable" target="_self">Read the stable docs</a>
  </div>
</template>

<style scoped>
.version-notice.home {
  margin-bottom: 0;
  border-radius: 0;
  text-align: center;
}
</style>
