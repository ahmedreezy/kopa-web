import axios from 'axios'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const customerApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
})

export function errorMessage(error) {
  if (error.response?.status === 419) return 'Your session expired. Refresh this page and try again.'
  return Object.values(error.response?.data?.errors || {})[0]?.[0]
    || error.response?.data?.message || 'Unable to reach Kopa. Please try again.'
}

export const useCustomer = defineStore('customer', () => {
  const customer = ref(null)
  const lenders = ref([])
  const loading = ref(true)
  const error = ref('')
  const sessionError = ref('')

  async function load() {
    loading.value = true
    error.value = ''
    sessionError.value = ''
    const [market, session] = await Promise.allSettled([
      customerApi.get('/marketplace'),
      customerApi.get('/customer/auth'),
    ])
    if (market.status === 'fulfilled') lenders.value = market.value.data.data
    else error.value = errorMessage(market.reason)
    if (session.status === 'fulfilled') customer.value = session.value.data.customer
    else sessionError.value = errorMessage(session.reason)
    loading.value = false
  }

  async function logout() {
    await customerApi.post('/customer/auth/logout')
    customer.value = null
  }

  customerApi.interceptors.response.use(response => response, error => {
    if (error.response?.status === 401) customer.value = null
    return Promise.reject(error)
  })

  return { customer, lenders, loading, error, sessionError, load, logout }
})
