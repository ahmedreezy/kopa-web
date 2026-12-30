<script setup>
import { computed } from 'vue'
import { PhCheck, PhPlus } from '@phosphor-icons/vue'
import { money } from '../utils/formatters'
import { term } from '../utils/marketplace'

const props = defineProps({
  offer: { type: Object, required: true },
  frequency: String,
  selected: Boolean,
  full: Boolean,
})
defineEmits(['toggle'])
const frequency = computed(() => props.frequency || props.offer.repayment_frequencies[0])
const payment = computed(() => props.offer.examples[frequency.value])
</script>

<template>
  <div class="directory-offer">
    <div class="product-title">
      <strong>{{ offer.name }}</strong>
      <p>{{ money(offer.principal_amount) }} · {{ term(offer) }}</p>
    </div>
    <dl class="directory-figures">
      <div><dt>Cash received</dt><dd>{{ money(offer.cash) }}</dd></div>
      <div>
        <dt>{{ frequency }} payment</dt>
        <dd>{{ money(payment.installment) }}</dd>
        <small v-if="payment.last_installment !== payment.installment">Final {{ money(payment.last_installment) }}</small>
      </div>
      <div><dt>Total to repay</dt><dd>{{ money(offer.total) }}</dd></div>
      <div><dt>Borrowing cost</dt><dd>{{ money(offer.cost) }}</dd></div>
    </dl>
    <button class="offer-select" :aria-pressed="selected" :disabled="full && !selected"
      :aria-label="(selected ? 'Remove ' : 'Compare ') + offer.name + ' from ' + offer.lender"
      @click="$emit('toggle', offer)">
      <PhCheck v-if="selected" :size="17"/><PhPlus v-else :size="17"/>
      {{ selected ? 'Selected' : 'Compare' }}
    </button>
  </div>
</template>
