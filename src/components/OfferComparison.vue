<script setup>
import { computed } from 'vue'
import { money } from '../utils/formatters'
import { commonFrequency, term } from '../utils/marketplace'
import OfferDetails from './OfferDetails.vue'

const props = defineProps({ offers: { type: Array, required: true }, frequency: String })
const periods = { monthly: 'monthly', annual: 'annually', loan_term: 'per term' }
const pair = computed(() => props.offers.length === 2)
const frequency = computed(() => {
  if (props.frequency && props.offers.every(offer => offer.examples[props.frequency])) return props.frequency
  return pair.value ? commonFrequency(...props.offers) : props.offers[0].repayment_frequencies[0]
})
const different = computed(() => pair.value && (props.offers[0].principal_amount !== props.offers[1].principal_amount
  || term(props.offers[0]) !== term(props.offers[1]) || !frequency.value))
const rows = [
  ['Loan amount', offer => money(offer.principal_amount)],
  ['Term', term],
  ['Cash you receive', offer => money(offer.cash)],
  ['Processing fee', offer => money(offer.fee)],
  ['Interest rate', offer => Number(offer.interest_rate) + '% ' + periods[offer.interest_period]],
  ['Total to repay', offer => money(offer.total)],
  ['Cost of borrowing', offer => money(offer.cost)],
  ['Repayment options', offer => offer.repayment_frequencies.join(', ')],
]
function payment(offer) {
  return offer.examples[frequency.value || offer.repayment_frequencies[0]]
}

function difference(first, second, higher, lower, equal) {
  if (first === second) return equal
  const label = props.offers[first > second ? 0 : 1].lender
  return label + ' ' + higher + ' ' + money(Math.abs(first - second)) + ' ' + lower + '.'
}

const explanation = computed(() => {
  if (!pair.value || different.value || props.offers[0].lender === props.offers[1].lender) return ''
  const [first, second] = props.offers
  return [
    difference(first.cash, second.cash, 'gives you', 'more upfront', 'Both offers give you the same cash upfront.'),
    difference(payment(first).installment, payment(second).installment, 'charges', 'more per regular payment', 'Regular payments are equal.'),
    difference(first.cost, second.cost, 'costs', 'more overall', 'Both offers cost the same overall.'),
  ].join(' ')
})
</script>

<template>
  <div class="comparison" :style="{ '--columns': offers.length }">
    <p v-if="different" class="public-notice">These offers differ in amount, duration or repayment frequency. Check each payment plan before comparing costs.</p>
    <div class="comparison-columns">
      <div v-for="offer in offers" :key="offer.id">
        <h3>{{ offer.lender }}</h3><p>{{ offer.name }}</p>
      </div>
    </div>
    <dl v-for="[label, value] in rows" :key="label" :class="{ 'cost-row': label === 'Cost of borrowing' }">
      <dt>{{ label }}</dt>
      <div class="comparison-columns"><dd v-for="offer in offers" :key="offer.id">{{ value(offer) }}</dd></div>
    </dl>
    <dl>
      <dt>Payment plan</dt>
      <div class="comparison-columns">
        <dd v-for="offer in offers" :key="offer.id">
          {{ payment(offer).count }} {{ frequency || offer.repayment_frequencies[0] }} payments
          <br>{{ money(payment(offer).installment) }}
          <small v-if="payment(offer).last_installment !== payment(offer).installment">Final payment {{ money(payment(offer).last_installment) }}</small>
        </dd>
      </div>
    </dl>
    <p v-if="explanation" class="comparison-insight">{{ explanation }}</p>
    <div class="comparison-columns">
      <div v-for="offer in offers" :key="offer.id">
        <OfferDetails :offer="offer"/>
        <RouterLink class="text-action" :to="'/lenders/' + offer.slug">Contact lender</RouterLink>
      </div>
    </div>
  </div>
</template>
