<script setup lang="ts">
import { useData } from 'vitepress'
import { useVersions } from '../versions'

const { theme } = useData()
const { open } = useVersions()
</script>

<template>
  <div v-if="theme.version !== 'stable'" class="version-notice">
    <template v-if="theme.version === 'next'">These docs describe the next release.</template>
    <template v-else>These docs describe {{ theme.version }}, an older release.</template>
    {{ ' ' }}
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
