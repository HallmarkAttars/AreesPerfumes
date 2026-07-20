// API-backed data-access layer for the admin app.
// Keeps the same function names used by admin pages, but swaps
// out localStorage mocks for real calls to the Express backend.

import { adminApi } from './api'

function withAuth(token) {
  return token || null
}

// The AuthContext should provide the JWT token; if not present, admin calls will fail.
function readToken() {
  try {
    const raw = localStorage.getItem('ad_admin_token')
    return raw || null
  } catch {
    return null
  }
}

export async function getProducts() {
  const data = await adminApi.get('/api/products', readToken())
  return data.products ?? []
}

export async function getProductsByBrand(brandSlug) {
  const data = await adminApi.get(`/api/brands/${brandSlug}/products`, readToken())
  return data.products ?? []
}

export async function getProduct(id) {
  const data = await adminApi.get(`/api/products/${id}`, readToken())
  return data.product ?? data ?? null
}

export async function createProduct(data) {
  const res = await adminApi.post('/api/admin/products', data, readToken())
  return res.product ?? res ?? null
}

export async function updateProduct(id, data) {
  const res = await adminApi.patch(`/api/admin/products/${id}`, data, readToken())
  return res.product ?? res ?? null
}

export async function deleteProduct(id) {
  await adminApi.del(`/api/admin/products/${id}`, readToken())
  return { success: true }
}

export async function toggleProductStatus(id) {
  // Backend supports PATCH /api/admin/products/:id/status?depends on implementation.
  // Try a generic endpoint.
  const res = await adminApi.patch(`/api/admin/products/${id}/status/toggle`, {}, readToken())
  return res.product ?? res ?? null
}

// --- Categories --------------------------------------------------------------
export async function getCategories() {
  const data = await adminApi.get('/api/admin/categories', readToken())
  return data.categories ?? []
}

export async function createCategory(data) {
  const res = await adminApi.post('/api/admin/categories', data, readToken())
  return res.category ?? res ?? null
}

export async function updateCategory(id, data) {
  const res = await adminApi.patch(`/api/admin/categories/${id}`, data, readToken())
  return res.category ?? res ?? null
}

export async function deleteCategory(id) {
  await adminApi.del(`/api/admin/categories/${id}`, readToken())
  return { success: true }
}

export async function getCategoryProductCount(categoryId) {
  // Backend doesn’t have this exact endpoint; compute from products if needed.
  const products = await getProducts()
  return products.filter((p) => String(p.category_id) === String(categoryId)).length
}

// --- Brands (if admin APIs exist, we will call them; otherwise keep as empty) --
export async function getBrands() {
  const data = await adminApi.get('/api/brands', readToken())
  return data.brands ?? []
}

// --- Orders ------------------------------------------------------------------
export async function getOrders() {
  const data = await adminApi.get('/api/admin/orders', readToken())
  return data.orders ?? []
}

export async function getOrder(id) {
  const data = await adminApi.get(`/api/admin/orders/${id}`, readToken())
  return data.order ?? data ?? null
}

export async function updateOrderStatus(id, status) {
  const res = await adminApi.patch(`/api/admin/orders/${id}/status`, { status }, readToken())
  return res.order ?? res ?? null
}

// --- Dashboard stats ---------------------------------------------------------
export async function getDashboardStats() {
  const data = await adminApi.get('/api/admin/stats', readToken())
  // Backend uses: total_products, total_orders, total_customers, total_revenue, recent_orders
  return {
    totalProducts: data.total_products,
    totalOrders: data.total_orders,
    totalCustomers: data.total_customers,
    revenue: data.total_revenue,
  }
}

// --- Auth (use real backend if available) -----------------------------------
export async function login(email, password) {
  const res = await adminApi.post('/api/auth/login', { email, password })

  // Expected response: { token } or { admin, token }
  const token = res.token ?? res.accessToken ?? res.jwt
  if (token) {
    localStorage.setItem('ad_admin_token', token)
  }

  return {
    success: Boolean(token),
    token,
    admin: res.admin ?? { name: email.split('@')[0], email },
  }
}

