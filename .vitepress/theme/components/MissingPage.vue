<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { takeMissingPage } from '../versions'

const { theme } = useData()
const route = useRoute()
const missing = ref<ReturnType<typeof takeMissingPage>>(null)

onMounted(() => {
  missing.value = takeMissingPage()
})

watch(() => route.path, () => {
  missing.value = null
})
</script>

<template>
  <div v-if="missing" class="version-notice" role="status">
    The {{ theme.version }} docs have no "{{ missing.title }}" page.
    <a :href="missing.url" target="_self">Go back to it</a>
  </div>
</template>
