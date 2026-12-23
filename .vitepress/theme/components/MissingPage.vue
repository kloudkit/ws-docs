<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { missingPage, useSite } from '../versions'

const { site: { value: { base } }, theme } = useData()
const route = useRoute()
const site = useSite()
const left = ref(false)

const from = computed(() =>
  site.value && !left.value && missingPage(site.value.versions.flat(), base, document.referrer)
    ? document.referrer
    : undefined)

watch(() => route.path, () => {
  left.value = true
})
</script>

<template>
  <div v-if="from" class="version-notice" role="status">
    The {{ theme.version }} docs do not have the page you came from.
    <a :href="from" target="_self">Go back to it</a>
  </div>
</template>
