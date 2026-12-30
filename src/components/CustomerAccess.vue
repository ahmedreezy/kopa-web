<script setup>
import { onMounted, ref } from 'vue'
import api from '../services/api'
import { errorMessage } from '../stores/customer'

const props = defineProps({ borrower: { type: Object, required: true } })
const endpoint = '/borrowers/' + props.borrower.id + '/access'
const status = ref('')
const invitation = ref('')
const error = ref('')
const busy = ref(false)
const copied = ref(false)

async function update(action) {
  busy.value = true
  error.value = ''
  copied.value = false
  try {
    const { data } = await api[action](endpoint)
    status.value = data.status || 'pending'
    invitation.value = data.token ? window.location.origin + '/account#' + data.token : ''
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(invitation.value)
    copied.value = true
  } catch {
    error.value = 'Select the invitation link and copy it manually.'
  }
}
onMounted(() => update('get'))
</script>

<template>
  <section class="premium-panel p-4 space-y-3">
    <div class="flex flex-wrap items-center gap-3">
      <strong>Customer portal</strong>
      <span v-if="status" class="capitalize text-sm">{{ status }}</span>
      <button v-if="status && status !== 'linked'" :disabled="busy" class="btn-secondary" @click="update('post')">
        {{ status === 'pending' ? 'Replace invitation' : 'Create invitation' }}
      </button>
      <button v-if="status && status !== 'unlinked'" :disabled="busy" class="btn-secondary" @click="update('delete')">
        {{ status === 'pending' ? 'Cancel invitation' : 'Revoke access' }}
      </button>
    </div>
    <p v-if="error" class="form-error">{{ error }}</p>
    <template v-if="invitation">
      <p class="text-sm">Share this link privately with the borrower. It expires in 24 hours and requires verification of {{ borrower.phone_number }}.</p>
      <div class="flex gap-2"><input class="field min-w-0" readonly :value="invitation" aria-label="Invitation link" @click="$event.target.select()">
        <button class="btn-secondary" @click="copyLink">{{ copied ? 'Copied' : 'Copy link' }}</button>
      </div>
    </template>
  </section>
</template>
