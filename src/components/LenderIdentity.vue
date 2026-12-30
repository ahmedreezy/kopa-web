<script setup>
import { computed, ref, watch } from 'vue'
import { customerApi } from '../stores/customer'

const props = defineProps({ lender: { type: Object, required: true } })
const failed = ref(false)
const logo = computed(() => props.lender.logo_url && customerApi.getUri({ url: props.lender.logo_url.slice(4) }))
watch(logo, () => { failed.value = false })
</script>

<template>
  <span class="company-mark" aria-hidden="true">
    <img v-if="logo && !failed" :src="logo" alt="" width="56" height="56" @error="failed = true">
    <template v-else>{{ lender.name[0] }}</template>
  </span>
</template>
