<script setup lang="ts">
import NavBadge from './NavBadge.vue'
import { github } from '../icons'
import { useSite } from '../versions'

const site = useSite()
</script>

<template>
  <NavBadge
    v-if="site?.stars"
    :icon="github"
    :value="site.stars"
    label="Stars"
    link="https://github.com/kloudkit/ws-meta"
  />
</template>
