<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import api from '../services/api'
import { errorMessage } from '../stores/customer'
import { money } from '../utils/formatters'

const profile = reactive({})
const products = ref([])
const preview = ref(false)
const busy = ref(false)
const error = ref('')
const message = ref('')
const selected = computed(() => products.value.filter(product => product.selected))
const logoId = ref(null)
const removeLogo = ref(false)
const previewLogo = ref('')
const logo = computed(() => {
  if (removeLogo.value) return ''
  if (previewLogo.value) return previewLogo.value
  return profile.logo_url ? api.getUri({ url: profile.logo_url.slice(4) }) : ''
})

async function upload(event) {
  const file = event.target.files[0]
  if (!file) return
  const form = new FormData()
  form.append('logo', file)
  busy.value = true
  error.value = ''
  try {
    const { data } = await api.post('/marketplace/logo', form)
    logoId.value = data.logo_id
    previewLogo.value = data.preview
    removeLogo.value = false
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
    event.target.value = ''
  }
}

async function load(action = 'get') {
  busy.value = true
  error.value = ''
  message.value = ''
  try {
    const payload = {
      ...profile,
      logo_id: logoId.value,
      remove_logo: removeLogo.value,
      featured_product_id: selected.value.some(product => product.id === profile.featured_product_id)
        ? profile.featured_product_id : null,
      products: selected.value.map(({ id, terms, updated_at }) => ({ id, terms, updated_at })),
    }
    const { data } = action === 'put'
      ? await api.put('/marketplace/settings', payload)
      : await api[action]('/marketplace/settings')
    Object.assign(profile, { featured_product_id: null }, data.profile)
    logoId.value = null
    previewLogo.value = ''
    removeLogo.value = false
    products.value = data.products.map(product => {
      const offer = data.offers.find(item => item.product_id === product.id)
      return { ...product, selected: Boolean(offer), terms: offer?.terms || '' }
    })
    preview.value = false
    if (action !== 'get') message.value = action === 'put' ? 'Listing published.' : 'Listing withdrawn.'
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
onMounted(() => load())
</script>

<template>
  <section class="premium-panel p-5 sm:p-7">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-xl font-semibold">{{ preview ? 'Review public listing' : 'Public listing' }}</h2>
      <span>{{ profile.published ? 'Published' : 'Private' }}</span>
    </div>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    <p v-if="message" class="form-success">{{ message }}</p>
    <form v-if="!preview" class="mt-5 space-y-5" @submit.prevent="preview = true">
      <div class="flex flex-wrap items-center gap-4">
        <img v-if="logo" :src="logo" alt="Company logo preview" class="size-16 object-contain">
        <label><span class="label">Company logo</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" :disabled="busy" @change="upload">
          <span class="block text-xs mt-1">PNG, JPEG or WebP · Up to 2 MB</span>
        </label>
        <button v-if="logo" type="button" class="btn-secondary" @click="removeLogo = true; logoId = null; previewLogo = ''">Remove logo</button>
      </div>
      <div class="form-grid">
        <label><span class="label">Public company name</span><input v-model.trim="profile.name" class="field" maxlength="150" required></label>
        <label><span class="label">Contact phone</span><input v-model.trim="profile.phone" type="tel" class="field" :required="!profile.website"></label>
        <label class="wide"><span class="label">Website</span><input v-model.trim="profile.website" class="field" type="url" placeholder="https://" :required="!profile.phone"></label>
        <label class="wide"><span class="label">About the lender</span><textarea v-model.trim="profile.description" class="field" rows="3" maxlength="2000"/></label>
      </div>
      <h3 class="font-semibold">Products to publish</h3>
      <p class="text-sm">Choose active products and provide full terms. Editing a published product removes it from the directory until you approve it again.</p>
      <p v-if="!products.length">Add an active product under Loan products first.</p>
      <div v-for="product in products" :key="product.id" class="border-t border-gray-200 pt-4">
        <label class="flex gap-3 items-center"><input v-model="product.selected" type="checkbox">{{ product.name }} · {{ money(product.principal_amount) }}</label>
        <label v-if="product.selected"><span class="label mt-3">Full terms and conditions</span><textarea v-model.trim="product.terms" class="field" maxlength="20000" rows="5" required/></label>
      </div>
      <label v-if="selected.length" class="block">
        <span class="label">Featured product</span>
        <select v-model="profile.featured_product_id" class="field">
          <option :value="null">First product alphabetically</option>
          <option v-for="product in selected" :key="product.id" :value="product.id">{{ product.name }}</option>
        </select>
      </label>
      <footer class="form-actions">
        <button v-if="profile.published" type="button" class="btn-secondary" :disabled="busy" @click="load('delete')">Withdraw listing</button>
        <button class="btn-primary" :disabled="busy || !selected.length">Preview</button>
      </footer>
    </form>
    <div v-else class="space-y-4 mt-5">
      <img v-if="logo" :src="logo" alt="Company logo preview" class="size-16 object-contain">
      <h3 class="text-xl font-semibold">{{ profile.name }}</h3>
      <p class="whitespace-pre-wrap">{{ profile.description }}</p>
      <p>{{ profile.phone }} {{ profile.website }}</p>
      <article v-for="product in selected" :key="product.id" class="border-t border-gray-200 pt-4 space-y-2">
        <h3 class="font-semibold">{{ product.name }} · {{ money(product.principal_amount) }} <span v-if="profile.featured_product_id === product.id">· Featured</span></h3>
        <p>{{ product.duration }} {{ product.duration_unit }} · {{ Number(product.interest_rate) }}% {{ product.interest_period.replace('_', ' ') }} · {{ product.repayment_frequencies.join(', ') }}</p>
        <p>Processing fee {{ product.processing_fee_type === 'percentage' ? Number(product.processing_fee_value) + '%' : money(product.processing_fee_value) }}</p>
        <p v-if="product.required_documents?.length">{{ product.required_documents.join(', ').replaceAll('_', ' ') }}</p>
        <p class="whitespace-pre-wrap">{{ product.terms }}</p>
      </article>
      <footer class="form-actions">
        <button class="btn-secondary" :disabled="busy" @click="preview = false">Edit</button>
        <button class="btn-primary" :disabled="busy" @click="load('put')">Approve and publish</button>
      </footer>
    </div>
  </section>
</template>
