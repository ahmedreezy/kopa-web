import { createRouter, createWebHistory } from 'vue-router'
import { userCan, userCanAny } from './utils/permissions'

const routes = [
  {
    path: '/', component: () => import('./layouts/CustomerShell.vue'), meta: { customer: true },
    children: [
      { path: '', name: 'explore', component: () => import('./views/MarketplaceView.vue') },
      { path: 'lenders/:slug', name: 'lender', component: () => import('./views/MarketplaceView.vue') },
      { path: 'compare', name: 'compare', component: () => import('./views/CompareView.vue') },
      { path: 'account', name: 'account', component: () => import('./views/AccountView.vue') },
      { path: 'saved', name: 'saved', component: () => import('./views/SavedView.vue') },
      { path: 'my-loans', name: 'my-loans', component: () => import('./views/MyLoansView.vue') },
      { path: 'my-loans/:link/:loan', name: 'my-loan', component: () => import('./views/MyLoansView.vue') },
    ],
  },
  { path: '/login', name: 'login', component: () => import('./views/LoginView.vue'), meta: { guest: true } },
  { path: '/register', name: 'register', component: () => import('./views/RegisterView.vue'), meta: { guest: true } },
  {
    path: '/', component: () => import('./layouts/AppShell.vue'),
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('./views/DashboardView.vue'), meta: { title: 'Dashboard', navSection: 'dashboard', permission: 'dashboard.view' } },
      { path: 'borrowers', name: 'borrowers', component: () => import('./views/BorrowersView.vue'), meta: { title: 'Borrowers', navSection: 'borrowers', permission: 'borrowers.view' } },
      { path: 'borrowers/new', name: 'create-borrower', component: () => import('./views/BorrowerFormView.vue'), meta: { title: 'New borrower', navSection: 'borrowers', permission: 'borrowers.manage' } },
      { path: 'borrowers/:id/edit', name: 'edit-borrower', component: () => import('./views/BorrowerFormView.vue'), meta: { title: 'Edit borrower', navSection: 'borrowers', permission: 'borrowers.manage' } },
      { path: 'borrowers/:id', name: 'borrower', component: () => import('./views/BorrowerView.vue'), meta: { title: 'Borrower profile', navSection: 'borrowers', permission: 'borrowers.view' } },
      { path: 'loans', name: 'loans', component: () => import('./views/LoansView.vue'), meta: { title: 'Loans', navSection: 'loans', permission: 'loans.view' } },
      { path: 'loans/new', name: 'create-loan', component: () => import('./views/CreateLoanView.vue'), meta: { title: 'New loan', navSection: 'loans', permission: 'loans.manage' } },
      { path: 'loans/:id', name: 'loan', component: () => import('./views/LoanView.vue'), meta: { title: 'Loan account', navSection: 'loans', permission: 'loans.view' } },
      { path: 'receipts/:id', name: 'receipt', component: () => import('./views/ReceiptView.vue'), meta: { title: 'Payment receipt', navSection: 'collections', permission: 'receipts.view' } },
      { path: 'payment-issues', name: 'payment-issues', component: () => import('./views/PaymentIssuesView.vue'), meta: { title: 'Payment issues', navSection: 'payment-issues', permission: 'repayments.create' } },
      { path: 'collections', name: 'collections', component: () => import('./views/CollectionsView.vue'), meta: { title: 'Collections', navSection: 'collections', permission: 'collections.view' } },
      { path: 'reports', name: 'reports', component: () => import('./views/ReportsView.vue'), meta: { title: 'Reports', navSection: 'reports', permission: 'reports.view' } },
      { path: 'staff', name: 'staff', component: () => import('./views/TeamView.vue'), meta: { title: 'Staff & branches', navSection: 'staff', permission: 'staff.view' } },
      { path: 'settings', name: 'settings', component: () => import('./views/SettingsView.vue'), meta: { title: 'Settings', navSection: 'settings', anyPermission: ['company.manage', 'loan_products.manage'] } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.path === from.path && to.meta.customer) return false
    return { top: 0 }
  },
})
router.beforeEach((to) => {
  if (to.meta.customer) return
  const signedIn = Boolean(localStorage.getItem('kopa_token'))
  if (!to.meta.guest && !signedIn) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.guest && signedIn) return { name: 'dashboard' }
  const user = JSON.parse(localStorage.getItem('kopa_user') || 'null')
  if (to.meta.permission && !userCan(user, to.meta.permission)) return { name: 'dashboard' }
  if (to.meta.anyPermission && !userCanAny(user, to.meta.anyPermission)) return { name: 'dashboard' }
})

window.addEventListener('kopa:unauthorized', () => router.push({ name: 'login' }))
export default router
