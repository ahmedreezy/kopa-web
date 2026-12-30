<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PhArrowLeft, PhArrowRight, PhArrowUpRight, PhCaretDown, PhMagnifyingGlass, PhPhone, PhSlidersHorizontal, PhX } from '@phosphor-icons/vue'
import { useCustomer } from '../stores/customer'
import { date, money } from '../utils/formatters'
import { filterLenders, selectedOffers, selectionQuery, term } from '../utils/marketplace'
import OfferDetails from '../components/OfferDetails.vue'
import DirectoryOffer from '../components/DirectoryOffer.vue'
import LenderIdentity from '../components/LenderIdentity.vue'
import MarketplaceGuides from '../components/MarketplaceGuides.vue'

const route = useRoute()
const router = useRouter()
const store = useCustomer()
const expanded = ref(new Set())
const showFilters = ref(false)
const lender = computed(() => store.lenders.find(item => item.slug === route.params.slug))
const offers = computed(() => store.lenders.flatMap(company => company.offers))
const selected = computed(() => selectedOffers(offers.value, route.query))
const filters = computed(() => Object.fromEntries(['q', 'amount', 'term', 'frequency']
  .map(key => [key, typeof route.query[key] === 'string' ? route.query[key] : ''])))
const filterCount = computed(() => [filters.value.amount, filters.value.term, filters.value.frequency].filter(Boolean).length)
const results = computed(() => filterLenders(store.lenders, filters.value))
const amounts = computed(() => [...new Set(offers.value.map(offer => offer.principal_amount))].sort((a, b) => a - b))
const terms = computed(() => [...new Set(offers.value.map(term))])
const frequencies = computed(() => [...new Set(offers.value.flatMap(offer => offer.repayment_frequencies))])
const compareLink = computed(() => ({
  name: 'compare',
  query: { ...selectionQuery(selected.value), frequency: filters.value.frequency || undefined },
}))

function setFilter(key, value) {
  const target = { query: { ...route.query, [key]: value || undefined } }
  if (key === 'q') router.replace(target)
  else router.push(target)
}

function toggle(offer) {
  const next = selected.value.includes(offer)
    ? selected.value.filter(item => item !== offer)
    : [...selected.value, offer]
  if (next.length <= 2) router.push({ query: { ...route.query, ...selectionQuery(next) } })
}

function expand(slug) {
  if (expanded.value.has(slug)) expanded.value.delete(slug)
  else expanded.value.add(slug)
}
</script>

<template>
  <template v-if="!route.params.slug">
    <section class="market-hero">
      <div>
        <h1>Find a loan that <em>fits.</em></h1>
        <p>See how much you’ll receive, what you’ll repay and when payments are due.</p>
        <div class="market-tools">
          <div class="search-box">
            <PhMagnifyingGlass :size="21"/>
            <input :value="filters.q" placeholder="Search lenders or products" aria-label="Search lenders or products"
              type="search" @input="setFilter('q', $event.target.value)">
          </div>
          <RouterLink :to="compareLink" class="public-button">Compare loans <PhArrowRight/></RouterLink>
        </div>
      </div>
      <img src="/kopa-shop.webp" width="1280" height="853" alt="A shop owner at her fabric counter" fetchpriority="high">
    </section>
    <section class="directory">
      <div class="public-row">
        <h2>Loan companies</h2>
        <div class="directory-controls">
          <span class="result-count" role="status">{{ results.length }} {{ results.length === 1 ? 'company' : 'companies' }}</span>
          <button v-if="filters.q && !filterCount" class="text-action clear-search" @click="setFilter('q', '')">Clear</button>
          <button v-if="store.lenders.length" class="text-action filter-toggle" aria-controls="market-filters" :aria-expanded="showFilters" @click="showFilters = !showFilters">
            <PhSlidersHorizontal :size="18"/>Filters{{ filterCount ? ' (' + filterCount + ')' : '' }}
          </button>
        </div>
      </div>
      <div v-if="store.lenders.length" id="market-filters" class="market-filters" :class="{ visible: showFilters }">
        <label>Loan amount
          <select :value="filters.amount" @change="setFilter('amount', $event.target.value)">
            <option value="">Any amount</option>
            <option v-for="amount in amounts" :key="amount" :value="amount">{{ money(amount) }}</option>
          </select>
        </label>
        <label>Duration
          <select :value="filters.term" @change="setFilter('term', $event.target.value)">
            <option value="">Any duration</option>
            <option v-for="duration in terms" :key="duration">{{ duration }}</option>
          </select>
        </label>
        <label>Repayment
          <select :value="filters.frequency" @change="setFilter('frequency', $event.target.value)">
            <option value="">Any frequency</option>
            <option v-for="frequency in frequencies" :key="frequency" :value="frequency">{{ frequency }}</option>
          </select>
        </label>
        <button v-if="Object.values(filters).some(Boolean)" class="text-action" @click="router.replace({ query: selectionQuery(selected) })">Reset filters</button>
      </div>
      <p v-if="!store.lenders.length && !store.error" class="public-notice">No lenders have published offers yet.</p>
      <p v-else-if="!results.length && !store.error" class="public-notice">No offers match your search. <button class="text-action" @click="router.replace({ query: selectionQuery(selected) })">Reset search and filters</button></p>
      <p v-if="results.length" class="directory-note">Estimated costs in UGX · Select up to two offers to compare</p>
      <TransitionGroup name="results" tag="div">
        <article v-for="company in results" :key="company.slug" class="company-row">
          <div class="company-heading">
            <LenderIdentity :lender="company"/>
            <div>
              <RouterLink :to="{ name: 'lender', params: { slug: company.slug }, query: route.query }" class="company-link">{{ company.name }}</RouterLink>
              <p v-if="company.description">{{ company.description }}</p>
            </div>
            <button class="text-action expand-company" :aria-expanded="expanded.has(company.slug)"
              :aria-controls="'products-' + company.slug" @click="expand(company.slug)">
              {{ company.offers.length }} {{ company.offers.length === 1 ? 'offer' : 'offers' }} <PhCaretDown/>
            </button>
          </div>
          <DirectoryOffer :offer="company.offers[0]" :selected="selected.includes(company.offers[0])"
            :full="selected.length === 2" :frequency="filters.frequency" @toggle="toggle"/>
          <div :id="'products-' + company.slug" class="company-expansion" :class="{ open: expanded.has(company.slug) }"
            :inert="!expanded.has(company.slug)">
            <div>
              <template v-for="(offer, index) in company.offers" :key="offer.id">
                <DirectoryOffer v-if="index" :offer="offer" :selected="selected.includes(offer)"
                  :full="selected.length === 2" :frequency="filters.frequency" @toggle="toggle"/>
                <OfferDetails :offer="offer" :label="'Terms for ' + offer.name"/>
              </template>
              <div class="public-actions">
                <a v-if="company.phone" class="text-action" :href="'tel:' + company.phone"><PhPhone/>{{ company.phone }}</a>
                <a v-if="company.website" class="text-action" :href="company.website" target="_blank" rel="noopener noreferrer">Visit website <PhArrowUpRight/></a>
                <RouterLink class="text-action" :to="{ name: 'lender', params: { slug: company.slug }, query: route.query }">Company profile <PhArrowRight/></RouterLink>
              </div>
            </div>
          </div>
        </article>
      </TransitionGroup>
    </section>
    <MarketplaceGuides :lenders="store.lenders"/>
  </template>
  <section v-else class="public-page">
    <RouterLink :to="{ name: 'explore', query: route.query }" class="text-action"><PhArrowLeft/>All lenders</RouterLink>
    <template v-if="lender">
      <div class="company-heading"><LenderIdentity :lender="lender"/><h1>{{ lender.name }}</h1></div>
      <p class="terms-copy">{{ lender.description }}</p>
      <small>Last updated {{ date(lender.updated_at) }}</small>
      <div class="public-actions">
        <a v-if="lender.phone" class="public-button" :href="'tel:' + lender.phone"><PhPhone/>{{ lender.phone }}</a>
        <a v-if="lender.website" class="text-action" :href="lender.website" target="_blank" rel="noopener noreferrer">Visit website <PhArrowUpRight/></a>
      </div>
      <h2>Loan products</h2>
      <p>Estimated costs based on the lender’s published terms.</p>
      <article v-for="offer in lender.offers" :key="offer.id" class="offer-card">
        <DirectoryOffer :offer="offer" :selected="selected.includes(offer)" :full="selected.length === 2" @toggle="toggle"/>
        <OfferDetails :offer="offer"/>
      </article>
    </template>
    <p v-else class="public-notice">This lender has no published offers.</p>
  </section>
  <aside v-if="selected.length" class="selection-bar" aria-label="Selected offers">
    <div class="selection-list" aria-live="polite">
      <button v-for="offer in selected" :key="offer.id" :aria-label="'Remove ' + offer.name + ' from comparison'" @click="toggle(offer)">
        <span>{{ offer.lender }} · {{ offer.name }}</span><PhX :size="16"/>
      </button>
    </div>
    <RouterLink :to="compareLink" class="public-button">{{ selected.length === 2 ? 'Compare 2 offers' : 'Choose second offer' }} <PhArrowRight/></RouterLink>
  </aside>
</template>
