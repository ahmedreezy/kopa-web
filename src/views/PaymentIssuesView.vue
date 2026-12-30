<script setup>
import { onMounted, ref } from 'vue'
import api from '../services/api'
import { date } from '../utils/formatters'
import { errorMessage } from '../stores/customer'

const issues = ref([])
const page = ref(1)
const pages = ref(1)
const busy = ref(false)
const error = ref('')

async function load(number = 1) {
  busy.value = true
  error.value = ''
  try {
    const { data } = await api.get('/payment-issues', { params: { page: number } })
    issues.value = data.data.map(issue => ({ ...issue, reply: '' }))
    page.value = data.current_page
    pages.value = data.last_page
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

async function respond(issue, resolved) {
  busy.value = true
  error.value = ''
  try {
    const { data } = await api.patch('/payment-issues/' + issue.id, { response: issue.reply, resolved })
    Object.assign(issue, data, { reply: '' })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
onMounted(() => load())
</script>

<template>
  <section class="space-y-4">
    <p v-if="error" class="form-error">{{ error }}</p>
    <p v-if="!busy && !issues.length" class="premium-panel p-5">No reported payment issues.</p>
    <article v-for="issue in issues" :key="issue.id" class="premium-panel p-5 space-y-3">
      <header class="flex justify-between gap-3">
        <RouterLink :to="'/loans/' + issue.loan_id" class="font-semibold underline">{{ issue.loan_number }}</RouterLink>
        <span>{{ issue.resolved_at ? 'Resolved' : 'Open' }} · {{ date(issue.created_at) }}</span>
      </header>
      <p class="whitespace-pre-wrap">{{ issue.message }}</p>
      <p v-for="reply in issue.responses" :key="reply.created_at" class="whitespace-pre-wrap text-sm">Sent to customer · {{ reply.message }}</p>
      <template v-if="!issue.resolved_at">
        <label><span class="label">Reply to customer</span><textarea v-model.trim="issue.reply" rows="3" maxlength="2000" class="field"/></label>
        <div class="flex flex-wrap gap-3">
          <button class="btn-secondary" :disabled="busy || !issue.reply" @click="respond(issue, false)">Send response</button>
          <button class="btn-primary" :disabled="busy || !issue.reply" @click="respond(issue, true)">Respond and resolve</button>
        </div>
      </template>
    </article>
    <div v-if="pages > 1" class="flex gap-3">
      <button :disabled="page === 1 || busy" @click="load(page - 1)">Previous</button>
      <span>{{ page }} / {{ pages }}</span>
      <button :disabled="page === pages || busy" @click="load(page + 1)">Next</button>
    </div>
  </section>
</template>
