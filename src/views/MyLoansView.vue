<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { PhArrowLeft, PhArrowRight, PhCheckCircle, PhDownloadSimple } from '@phosphor-icons/vue'
import { customerApi, errorMessage, useCustomer } from '../stores/customer'
import { money, date } from '../utils/formatters'

const route = useRoute()
const store = useCustomer()
const loans = ref([])
const loan = ref(null)
const loading = ref(true)
const error = ref('')
const message = ref('')
const sending = ref(false)
const endpoint = computed(() => route.params.loan
  ? '/customer/loans/' + route.params.link + '/' + route.params.loan
  : '/customer/loans')
const next = computed(() => loan.value?.schedule.find(item => item.amount_paid < item.amount_due))
const progress = computed(() => loan.value?.total_payable
  ? Math.max(0, Math.min(100, 100 * (1 - loan.value.outstanding_amount / loan.value.total_payable))) : 0)
const periods = { monthly: 'per month', annual: 'per year', loan_term: 'for the term' }
const labels = {
  principal_amount: 'Loan amount', net_disbursement_amount: 'Cash received', fees_amount: 'Fees',
  total_interest: 'Interest', total_payable: 'Total to repay',
}

onMounted(async () => {
  if (!store.customer) return
  try {
    const { data } = await customerApi.get(endpoint.value)
    if (route.params.loan) loan.value = data
    else loans.value = data.data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})

async function report() {
  sending.value = true
  error.value = ''
  try {
    const { data } = await customerApi.post(endpoint.value + '/issues', { message: message.value })
    loan.value.issues.unshift(data)
    message.value = ''
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    sending.value = false
  }
}

async function download(receipt) {
  try {
    const { data } = await customerApi.get(endpoint.value + '/receipts/' + receipt.id, { responseType: 'blob' })
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = receipt.receipt_number + '.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (e) {
    error.value = errorMessage(e)
  }
}
</script>

<template>
  <section class="public-page">
    <RouterLink v-if="route.params.loan" to="/my-loans" class="text-action"><PhArrowLeft/>All loans</RouterLink>
    <h1>{{ route.params.loan ? 'My loan' : 'My loans' }}</h1>
    <RouterLink v-if="!store.customer" :to="{ name: 'account', query: { next: route.fullPath } }" class="public-button">Sign in to see your loans</RouterLink>
    <p v-else-if="loading">Loading loans…</p>
    <p v-if="error" class="public-notice" role="alert">{{ error }}</p>
    <template v-if="!loading && !error && !route.params.loan">
      <p v-if="!loans.length">You have no linked loans. Ask your lender for an invitation, or explore offers to save for later.</p>
      <RouterLink v-for="item in loans" :key="item.link + item.id" :to="'/my-loans/' + item.link + '/' + item.id" class="lender-row">
        <div><h3>{{ item.lender }}</h3><p>{{ item.product_name }} · {{ item.loan_number }}</p></div>
        <strong>{{ money(item.outstanding_amount) }} remaining</strong><PhArrowRight/>
      </RouterLink>
    </template>
    <template v-if="store.customer && loan">
      <p>{{ loan.lender }} · {{ loan.loan_number }}</p>
      <section class="balance-card">
        <p>Remaining balance</p><strong>{{ money(loan.outstanding_amount) }}</strong>
        <div class="balance-progress"><span :style="{ width: progress + '%' }"/></div>
        <template v-if="next">
          <p>Next payment</p><b>{{ money(next.amount_due - next.amount_paid) }} · {{ date(next.due_date) }}</b>
        </template>
        <p v-else-if="!loan.outstanding_amount">Paid in full</p>
      </section>
      <h2>Payment history</h2>
      <p v-if="!loan.payments.length">No payments recorded yet.</p>
      <div v-for="(payment, index) in loan.payments" :key="index" class="payment-row">
        <PhCheckCircle v-if="payment.entry_type === 'payment' && payment.receipt?.status !== 'reversed'" :size="23"/>
        <div>
          <strong>{{ money(payment.amount) }}</strong>
          <p>{{ date(payment.paid_at) }} · {{ payment.entry_type === 'reversal' ? 'Reversal' : payment.receipt?.status === 'reversed' ? 'Reversed' : 'Paid' }}</p>
        </div>
        <button v-if="payment.receipt" class="text-action" @click="download(payment.receipt)">Receipt <PhDownloadSimple/></button>
      </div>
      <details class="offer-details">
        <summary>View repayment plan</summary>
        <div v-for="item in loan.schedule" :key="item.installment_number" class="payment-row">
          <span>{{ date(item.due_date) }}</span>
          <span>{{ money(item.amount_due) }} due<br>{{ money(item.amount_paid) }} paid</span>
        </div>
      </details>
      <details class="offer-details">
        <summary>Review agreed terms</summary>
        <p>{{ loan.product.name }}</p>
        <p v-if="loan.terms.interest_rate != null">{{ Number(loan.terms.interest_rate) }}% {{ periods[loan.terms.interest_period] }}</p>
        <p v-if="loan.terms.duration">{{ loan.terms.duration }} {{ loan.terms.duration_unit }} · {{ loan.terms.repayment_frequency }}</p>
        <dl class="offer-figures">
          <template v-for="(label, key) in labels" :key="key">
            <div v-if="loan.terms[key] != null"><dt>{{ label }}</dt><dd>{{ money(loan.terms[key]) }}</dd></div>
          </template>
        </dl>
      </details>
      <details class="offer-details">
        <summary>Report a payment issue</summary>
        <form @submit.prevent="report">
          <label>Missing or incorrect payment
            <textarea v-model.trim="message" rows="4" maxlength="2000" required placeholder="Include the payment date, amount and any reference."/>
          </label>
          <button class="public-button" :disabled="sending || !message">Send to lender</button>
        </form>
        <article v-for="issue in loan.issues" :key="issue.id" class="offer-card">
          <strong>{{ issue.resolved_at ? 'Resolved' : 'Open' }} · {{ date(issue.created_at) }}</strong>
          <p class="terms-copy">{{ issue.message }}</p>
          <p v-for="reply in issue.responses" :key="reply.created_at" class="terms-copy">Lender response · {{ reply.message }}</p>
        </article>
      </details>
    </template>
  </section>
</template>
