// Mock data-access layer for the admin app.
// Same contract as the storefront's mockApi.js: async functions returning
// Promises, backed for now by local JS arrays / localStorage. Swapping in
// real fetch() calls to the Express API later only touches this file.

import productsSeed from '../data/products.json'
import categoriesSeed from '../data/categories.json'
import brandsSeed from '../data/brands.json'
import ordersSeed from '../data/orders.json'

const DELAY = 300

function wait(ms = DELAY) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// --- localStorage-backed mutable copies of the seed data -------------------
const KEYS = { products: 'ad_admin_products', categories: 'ad_admin_categories', orders: 'ad_admin_orders' }

function load(key, seed) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : structuredClone(seed)
  } catch {
    return structuredClone(seed)
  }
}

function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data))
}

let products = load(KEYS.products, productsSeed)
let categories = load(KEYS.categories, categoriesSeed)
let orders = load(KEYS.orders, ordersSeed)
const brands = brandsSeed // static for this pass

// --- Products ---------------------------------------------------------------
export async function getProducts() {
  await wait()
  return [...products]
}

export async function getProductsByBrand(brandSlug) {
  await wait()
  const brand = brands.find((b) => b.slug === brandSlug)
  if (!brand) return []
  return products.filter((p) => p.brand_id === brand.id)
}

export async function getProduct(id) {
  await wait()
  return products.find((p) => p.id === id) || null
}

export async function createProduct(data) {
  await wait()
  const newProduct = { ...data, id: `p${Date.now()}` }
  products = [newProduct, ...products]
  save(KEYS.products, products)
  return newProduct
}

export async function updateProduct(id, data) {
  await wait()
  products = products.map((p) => (p.id === id ? { ...p, ...data } : p))
  save(KEYS.products, products)
  return products.find((p) => p.id === id)
}

export async function deleteProduct(id) {
  await wait()
  products = products.filter((p) => p.id !== id)
  save(KEYS.products, products)
  return { success: true }
}

export async function toggleProductStatus(id) {
  await wait(150)
  products = products.map((p) => (p.id === id ? { ...p, active: p.active === false ? true : false } : p))
  save(KEYS.products, products)
  return products.find((p) => p.id === id)
}

// --- Categories --------------------------------------------------------------
export async function getCategories() {
  await wait()
  return [...categories]
}

export async function createCategory(data) {
  await wait()
  const newCategory = { ...data, id: `c${Date.now()}` }
  categories = [newCategory, ...categories]
  save(KEYS.categories, categories)
  return newCategory
}

export async function updateCategory(id, data) {
  await wait()
  categories = categories.map((c) => (c.id === id ? { ...c, ...data } : c))
  save(KEYS.categories, categories)
  return categories.find((c) => c.id === id)
}

export async function deleteCategory(id) {
  await wait()
  categories = categories.filter((c) => c.id !== id)
  save(KEYS.categories, categories)
  return { success: true }
}

export async function getCategoryProductCount(categoryId) {
  await wait(100)
  return products.filter((p) => p.category_id === categoryId).length
}

// --- Brands (read-only in this pass) -----------------------------------------
export async function getBrands() {
  await wait()
  return [...brands]
}

// --- Orders --------------------------------------------------------------------
export async function getOrders() {
  await wait()
  return [...orders]
}

export async function getOrder(id) {
  await wait()
  return orders.find((o) => o.id === id) || null
}

export async function updateOrderStatus(id, status) {
  await wait(200)
  orders = orders.map((o) => (o.id === id ? { ...o, status } : o))
  save(KEYS.orders, orders)
  return orders.find((o) => o.id === id)
}

// --- Dashboard stats -------------------------------------------------------------
export async function getDashboardStats() {
  await wait()
  const revenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0)
  const customers = new Set(orders.map((o) => o.customer)).size
  return {
    totalProducts: products.length,
    totalOrders: orders.length,
    totalCustomers: customers,
    revenue,
  }
}

// --- Auth (fake) ---------------------------------------------------------------
export async function login(email, password) {
  await wait(400)
  if (!email || !password) {
    return { success: false, message: 'Email and password are required.' }
  }
  return { success: true, admin: { name: email.split('@')[0], email } }
}
