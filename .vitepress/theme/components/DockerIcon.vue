<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import NavBadge from './NavBadge.vue'
import { docker } from '../icons'

const { theme } = useData()

const tag = computed(() => (theme.value.version === 'next' ? 'dev' : `v${theme.value.release}`))
</script>

<template>
  <NavBadge
    :icon="docker"
    :link="withBase('/changelog')"
    :title="`ghcr.io/kloudkit/workspace:${tag}`"
    :value="tag"
    color="#ef9f76"
    label="docker"
  />
</template>
