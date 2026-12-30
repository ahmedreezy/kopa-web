<script setup>
import { money, date } from '../utils/formatters'

defineProps({ offer: { type: Object, required: true }, label: { type: String, default: 'View terms' } })
const periods = { monthly: 'per month', annual: 'per year', loan_term: 'for the full term' }
</script>

<template>
  <details class="offer-details">
    <summary>{{ label }}</summary>
    <div class="offer-copy">
      <p v-if="offer.description">{{ offer.description }}</p>
      <p>Simple interest of {{ Number(offer.interest_rate) }}% {{ periods[offer.interest_period] }}. Processing fee of {{ money(offer.fee) }} deducted upfront.</p>
      <p v-for="(example, frequency) in offer.examples" :key="frequency">
        {{ example.count }} {{ frequency }} payments.
        <span v-if="example.last_installment === example.installment">{{ money(example.installment) }} each.</span>
        <span v-else>{{ example.count - 1 }} of {{ money(example.installment) }} and a final payment of {{ money(example.last_installment) }}.</span>
      </p>
      <p v-if="offer.required_documents?.length">Required documents</p>
      <ul><li v-for="item in offer.required_documents" :key="item">{{ item.replaceAll('_', ' ') }}</li></ul>
      <p class="terms-copy">{{ offer.terms }}</p>
      <small>Published {{ date(offer.published_at) }}</small>
    </div>
  </details>
</template>
