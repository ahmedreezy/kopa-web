<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { PhArrowsLeftRight, PhArrowUpRight, PhBookmarkSimple, PhCompass, PhWallet } from '@phosphor-icons/vue'
import KopaLogo from '../components/KopaLogo.vue'
import { useCustomer } from '../stores/customer'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource-variable/inter/index.css'
import '../customer.css'

const store = useCustomer()
const route = useRoute()
const comparison = computed(() => {
  if (!['explore', 'lender', 'compare'].includes(route.name)) return { name: 'compare' }
  const { first, second, frequency, example } = route.query
  return { name: 'compare', query: { first, second, frequency, example } }
})
onMounted(store.load)
</script>

<template>
  <div class="customer-site">
    <header class="public-header">
      <div class="public-wrap">
        <RouterLink class="public-logo" to="/"><KopaLogo :size="37"/>Kopa</RouterLink>
        <nav aria-label="Customer navigation">
          <RouterLink to="/" :class="{ selected: route.name === 'lender' }"><PhCompass/>Explore</RouterLink>
          <RouterLink :to="comparison"><PhArrowsLeftRight/>Compare</RouterLink>
          <RouterLink to="/saved"><PhBookmarkSimple/>Saved</RouterLink>
          <RouterLink to="/my-loans" :class="{ selected: route.name === 'my-loan' }"><PhWallet/>My loans</RouterLink>
        </nav>
        <div class="public-actions">
          <RouterLink v-if="!store.customer" to="/account">Sign in</RouterLink>
          <RouterLink class="public-button" to="/account">{{ store.customer ? 'My account' : 'Join' }}</RouterLink>
        </div>
      </div>
    </header>
    <main class="public-wrap">
      <p v-if="store.loading" class="public-notice" role="status">Loading Kopa…</p>
      <template v-else>
        <p v-if="store.error || store.sessionError" class="public-notice" role="alert">
          {{ store.error || store.sessionError }} <button class="text-action" @click="store.load">Retry</button>
        </p>
        <RouterView :key="route.path"/>
      </template>
    </main>
    <footer class="public-wrap public-footer">
      <RouterLink to="/login">Lender staff sign in <PhArrowUpRight/></RouterLink>
      <RouterLink to="/register">Register a lending company</RouterLink>
    </footer>
  </div>
</template>
