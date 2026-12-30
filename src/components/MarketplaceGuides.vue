<script setup>
import { computed } from 'vue'
import { money } from '../utils/formatters'

const props = defineProps({ lenders: { type: Array, required: true } })
const example = computed(() => props.lenders.flatMap(lender => lender.offers).find(offer => offer.fee > 0))
</script>

<template>
  <section class="market-guides">
    <h2>Before you borrow</h2>
    <div>
      <article>
        <h3>How fees affect your loan</h3>
        <p v-if="example">On a {{ money(example.principal_amount) }} loan, a {{ money(example.fee) }} upfront fee leaves you with {{ money(example.cash) }}. Repaying {{ money(example.total) }} brings the cost of borrowing to {{ money(example.cost) }}.</p>
        <p v-else>A fee deducted upfront reduces the cash you receive. Subtract that cash from the total repayment to find the cost of borrowing.</p>
        <small v-if="example">Estimate from {{ example.lender }} · {{ example.name }}</small>
      </article>
      <article>
        <h3>What to prepare</h3>
        <p>Some lenders ask for identification, proof of residence or evidence of income. Open the product terms to see what your lender requires.</p>
      </article>
      <article>
        <h3>Keep your offers and loans together</h3>
        <p><RouterLink to="/account">Join with your phone number</RouterLink> to save offers before you borrow. Already have a loan? Ask your lender for an invitation to see your payment plan and receipts.</p>
      </article>
    </div>
  </section>
</template>
