<script setup lang="ts">
import { onMounted, ref } from 'vue'
import NavBadge from './NavBadge.vue'
import { github } from '../icons'
import { loadSite } from '../versions'

const stars = ref<string>()

onMounted(async () => {
  stars.value = (await loadSite())?.stars
})
</script>

<template>
  <NavBadge
    v-if="stars"
    :icon="github"
    :value="stars"
    color="#dfb317"
    label="stars"
    link="https://github.com/kloudkit/ws-meta"
  />
</template>
