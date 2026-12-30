<script setup>
import { computed, onMounted, ref } from 'vue'
import { customerApi, errorMessage, useCustomer } from '../stores/customer'
import { date } from '../utils/formatters'
import OfferComparison from '../components/OfferComparison.vue'

const store = useCustomer()
const saved = ref([])
const error = ref('')
const loading = ref(false)
const offers = computed(() => store.lenders.flatMap(lender => lender.offers))
function current(offer) {
  return offers.value.find(item => item.product_id === offer.product_id && item.slug === offer.slug)
}

onMounted(async () => {
  if (!store.customer) return
  loading.value = true
  try {
    saved.value = (await customerApi.get('/customer/saved')).data.data
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
})

async function remove(id) {
  try {
    await customerApi.delete('/customer/saved/' + id)
    saved.value = saved.value.filter(item => item.id !== id)
  } catch (e) {
    error.value = errorMessage(e)
  }
}
</script>

<template>
  <section class="public-page">
    <h1>Saved offers</h1>
    <RouterLink v-if="!store.customer" class="public-button" to="/account?next=/saved">Sign in to see your saved offers</RouterLink>
    <p v-else-if="loading">Loading offers…</p>
    <p v-else-if="error" role="alert" class="public-notice">{{ error }}</p>
    <template v-else-if="!saved.length">
      <p>Save an offer or comparison to review it here.</p>
      <RouterLink class="public-button" to="/">Explore lenders</RouterLink>
    </template>
    <article v-for="entry in store.customer ? saved : []" :key="entry.id" class="offer-card">
      <div class="public-row">
        <h3>Saved {{ date(entry.created_at) }}</h3>
        <button class="text-action" @click="remove(entry.id)">Remove</button>
      </div>
      <OfferComparison :offers="entry.offers"/>
      <template v-for="offer in entry.offers" :key="offer.id">
        <p v-if="!current(offer) && !store.error" class="public-notice">{{ offer.lender }} · {{ offer.name }} is no longer available.</p>
        <section v-else-if="current(offer) && current(offer).id !== offer.id">
          <h3>Saved and current terms</h3>
          <div class="comparison-columns"><strong>Saved</strong><strong>Current</strong></div>
          <OfferComparison :offers="[offer, current(offer)]"/>
        </section>
      </template>
    </article>
  </section>
</template>
