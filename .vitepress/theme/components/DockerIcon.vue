<script setup lang="ts">
import { useData } from 'vitepress'

const { theme } = useData()

const image = theme.value.version === 'next'
  ? { tag: 'dev', link: 'https://github.com/orgs/kloudkit/packages/container/package/workspace' }
  : {
      tag: `v${theme.value.release}`,
      link: `https://github.com/kloudkit/ws-meta/releases/tag/v${theme.value.release}`,
    }
</script>

<template>
  <a :href="image.link">
    <img style="margin-left: 15px" :alt="`Docker image ${image.tag}`"
      :src="`https://img.shields.io/badge/${image.tag}-a?style=for-the-badge&logo=docker&logoColor=c6d0f5&label=docker&labelColor=414559&color=ef9f76`">
  </a>
</template>
