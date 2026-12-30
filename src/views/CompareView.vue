<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PhBookmarkSimple, PhLinkSimple, PhArrowLeft } from '@phosphor-icons/vue'
import { useCustomer, customerApi, errorMessage } from '../stores/customer'
import { selectedOffers, selectionQuery, starterPair } from '../utils/marketplace'
import OfferComparison from '../components/OfferComparison.vue'

const route = useRoute()
const router = useRouter()
const store = useCustomer()
const offers = computed(() => store.lenders.flatMap(lender => lender.offers))
const selected = computed(() => selectedOffers(offers.value, route.query))
const example = computed(() => route.query.example === '1')
const missing = computed(() => [route.query.first, route.query.second].some(id => id && !offers.value.some(offer => offer.id === id)))
const saving = ref(false)
const error = ref('')
const saved = ref(false)
const copied = ref(false)

watch(() => route.fullPath, () => {
  saved.value = false
  copied.value = false
  error.value = ''
  if (route.name !== 'compare' || route.query.first || route.query.second || route.query.manual || store.error) return
  const pair = starterPair(store.lenders)
  if (pair.length) router.replace({ query: { ...route.query, ...selectionQuery(pair), example: '1' } })
}, { immediate: true })

function select(key, value) {
  router.push({ query: { ...route.query, [key]: value || undefined, example: undefined, manual: '1' } })
}

async function share() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
  } catch {
    error.value = 'Copy the link from your browser’s address bar to share this comparison.'
  }
}

async function save() {
  if (!store.customer) return router.push({ name: 'account', query: { next: route.fullPath } })
  saving.value = true
  try {
    await customerApi.post('/customer/saved', { offers: selected.value.map(offer => offer.id) })
    saved.value = true
  } catch (e) {
    error.value = errorMessage(e)
    if (e.response?.status === 409) await store.load()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="public-page">
    <RouterLink :to="{ name: 'explore', query: { ...selectionQuery(selected), frequency: route.query.frequency } }" class="text-action"><PhArrowLeft/>Explore lenders</RouterLink>
    <h1>Compare loans</h1>
    <p v-if="!offers.length" class="public-notice">There are no published offers to compare yet.</p>
    <template v-else>
      <p v-if="missing" class="public-notice">An offer has changed or been withdrawn. Choose a replacement.</p>
      <p v-else-if="example">Example comparison · Two lenders offering the same amount, term and repayment frequency. Change either offer below.</p>
      <p v-else-if="!selected.length && !route.query.manual" class="public-notice">No two lenders offer the same amount, term and repayment frequency. Choose offers to compare their differences.</p>
      <p v-else-if="selected.length === 1">Choose a second offer to compare, or save this one for later.</p>
      <div class="comparison-columns">
        <label v-for="key in ['first', 'second']" :key="key">
          {{ key === 'first' ? 'First offer' : 'Second offer' }}
          <select :value="route.query[key] || ''" :disabled="saving" @change="select(key, $event.target.value)">
            <option value="">Choose a loan</option>
            <option v-for="offer in offers" :key="offer.id" :value="offer.id"
              :disabled="selected.some(item => item.id === offer.id && route.query[key] !== offer.id)">
              {{ offer.lender }} · {{ offer.name }}
            </option>
          </select>
        </label>
      </div>
      <template v-if="selected.length">
        <OfferComparison :offers="selected" :frequency="typeof route.query.frequency === 'string' ? route.query.frequency : ''"/>
        <p>Estimates based on published terms. Your lender confirms the final agreement.</p>
        <p v-if="error" role="alert" class="public-notice">{{ error }}</p>
        <div class="public-actions">
          <RouterLink v-if="saved" to="/saved" class="text-action">Saved · View saved offers</RouterLink>
          <button v-else class="public-button" :disabled="saving" @click="save">
            <PhBookmarkSimple/>{{ store.customer ? 'Save' : 'Sign in to save' }} {{ selected.length === 2 ? 'comparison' : 'offer' }}
          </button>
          <button v-if="selected.length === 2" class="text-action" @click="share"><PhLinkSimple/>{{ copied ? 'Link copied' : 'Copy comparison link' }}</button>
        </div>
      </template>
    </template>
  </section>
</template>
