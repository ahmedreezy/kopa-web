<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PhArrowRight } from '@phosphor-icons/vue'
import { customerApi, errorMessage, useCustomer } from '../stores/customer'

const store = useCustomer()
const route = useRoute()
const router = useRouter()
const phone = ref('')
const code = ref('')
const sent = ref(false)
const busy = ref(false)
const error = ref('')
const token = computed(() => route.hash.slice(1))
const destination = computed(() => {
  const next = typeof route.query.next === 'string' ? router.resolve(route.query.next) : null
  return next?.meta.customer && next.name !== 'account' ? next.fullPath : '/saved'
})

async function submit() {
  busy.value = true
  error.value = ''
  try {
    if (!sent.value) {
      await customerApi.post('/customer/auth/code', { phone: phone.value })
      sent.value = true
    } else {
      const { data } = await customerApi.post('/customer/auth/verify', { phone: phone.value, code: code.value })
      store.customer = data.customer
      if (!token.value) await router.replace(destination.value)
    }
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

async function connect() {
  busy.value = true
  error.value = ''
  try {
    await customerApi.post('/customer/links', { token: token.value })
    await router.replace('/my-loans')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

async function logout() {
  busy.value = true
  error.value = ''
  try {
    await store.logout()
    sent.value = false
    code.value = ''
    phone.value = ''
    if (!token.value) await router.replace('/')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="public-page account-page">
    <h1>{{ store.customer ? 'My account' : 'Sign in or join' }}</h1>
    <p v-if="token">Use the phone number registered with your lender to connect your loans.</p>
    <p v-else-if="!store.customer">Save offers and track your loans with one Kopa account. You can join before taking a loan.</p>
    <p v-if="error" role="alert" class="public-notice">{{ error }}</p>
    <template v-if="store.customer">
      <p>{{ store.customer.phone }}</p>
      <button v-if="token" class="public-button" :disabled="busy" @click="connect">Connect my loans <PhArrowRight/></button>
      <template v-else>
        <RouterLink class="lender-row" to="/saved">Saved offers <PhArrowRight/></RouterLink>
        <RouterLink class="lender-row" to="/my-loans">My loans <PhArrowRight/></RouterLink>
      </template>
      <button class="text-action" :disabled="busy" @click="logout">Sign out</button>
    </template>
    <form v-else @submit.prevent="submit">
      <label>Mobile number
        <input v-model.trim="phone" type="tel" autocomplete="tel" placeholder="0772 123 456" required :disabled="sent || busy">
      </label>
      <template v-if="sent">
        <label>Six-digit SMS code
          <input v-model.trim="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
        </label>
        <p>The code expires in five minutes.</p>
      </template>
      <button class="public-button" :disabled="busy">{{ sent ? 'Verify and continue' : 'Send SMS code' }} <PhArrowRight/></button>
      <button v-if="sent" type="button" class="text-action" :disabled="busy" @click="sent = false; code = ''; error = ''">Change number or request another code</button>
    </form>
  </section>
</template>
