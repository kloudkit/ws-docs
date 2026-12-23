<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { useVersions } from '../versions'

const { theme } = useData()
const { open } = useVersions()

const described = computed(() =>
  theme.value.version === 'next' ? 'the next release' : `${theme.value.version}, an older release`)
</script>

<template>
  <div v-if="theme.version !== 'stable'" class="version-notice">
    These docs describe {{ described }}.
    <a href="/" target="_self" @click.prevent="open('/')">Read the stable docs</a>
  </div>
</template>

<style scoped>
.version-notice.home {
  margin-bottom: 0;
  border-radius: 0;
  text-align: center;
}
</style>
