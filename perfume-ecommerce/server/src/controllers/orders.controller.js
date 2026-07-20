const supabase = require('../config/supabase')

const VALID_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

function generateOrderNumber() {
  const randomSixDigits = Math.floor(100000 + Math.random() * 900000)
  return `ORD-${randomSixDigits}`
}

// POST /api/orders
// Public. Called by the storefront checkout flow.
async function createOrder(req, res) {
  try {
    const { customer_name, phone, address, pincode, message, items, total_amount } = req.body

    if (!customer_name || !phone || !address || !pincode || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        error: 'customer_name, phone, address, pincode, and at least one item are required.',
      })
    }

    if (total_amount === undefined || total_amount === null || isNaN(Number(total_amount))) {
      return res.status(400).json({ error: 'total_amount is required and must be a number.' })
    }

    const orderNumber = generateOrderNumber()

    const { data, error } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_name,
        phone,
        address,
        pincode,
        message: message ?? null,
        items,
        total_amount,
        status: 'pending',
      })
      .select('*')
      .single()

    if (error) {
      console.error('createOrder error:', error)
      return res.status(500).json({ error: 'Failed to place order.' })
    }

    return res.status(201).json({ order: data })
  } catch (err) {
    console.error('createOrder error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

// GET /api/admin/orders
// Protected. Newest first. Supports ?status= and ?search= (order_number or customer_name).
async function getOrders(req, res) {
  try {
    const { status, search } = req.query

    let query = supabase.from('orders').select('*').order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)
    if (search) query = query.or(`order_number.ilike.%${search}%,customer_name.ilike.%${search}%`)

    const { data, error } = await query

    if (error) {
      console.error('getOrders error:', error)
      return res.status(500).json({ error: 'Failed to fetch orders.' })
    }

    return res.json({ orders: data })
  } catch (err) {
    console.error('getOrders error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

// GET /api/admin/orders/:id
// Protected.
async function getOrderById(req, res) {
  try {
    const { id } = req.params

    const { data, error } = await supabase.from('orders').select('*').eq('id', id).maybeSingle()

    if (error) {
      console.error('getOrderById error:', error)
      return res.status(500).json({ error: 'Failed to fetch order.' })
    }
    if (!data) {
      return res.status(404).json({ error: 'Order not found.' })
    }

    return res.json({ order: data })
  } catch (err) {
    console.error('getOrderById error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

// PATCH /api/admin/orders/:id/status
// Protected.
async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params
    const { status } = req.body

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}.`,
      })
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select('*')
      .maybeSingle()

    if (error) {
      console.error('updateOrderStatus error:', error)
      return res.status(500).json({ error: 'Failed to update order status.' })
    }
    if (!data) {
      return res.status(404).json({ error: 'Order not found.' })
    }

    return res.json({ order: data })
  } catch (err) {
    console.error('updateOrderStatus error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

// GET /api/admin/stats
// Protected. Dashboard summary.
async function getDashboardStats(req, res) {
  try {
    const [{ count: totalProducts, error: prodError }, { data: allOrders, error: ordersError }] = await Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase.from('orders').select('phone, total_amount, status'),
    ])

    if (prodError) {
      console.error('getDashboardStats products error:', prodError)
      return res.status(500).json({ error: 'Failed to compute stats.' })
    }
    if (ordersError) {
      console.error('getDashboardStats orders error:', ordersError)
      return res.status(500).json({ error: 'Failed to compute stats.' })
    }

    const totalOrders = allOrders.length
    const totalCustomers = new Set(allOrders.map((o) => o.phone)).size
    const totalRevenue = allOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount), 0)

    const { data: recentOrders, error: recentError } = await supabase
      .from('orders')
      .select('id, order_number, customer_name, status, total_amount, created_at')
      .order('created_at', { ascending: false })
      .limit(5)

    if (recentError) {
      console.error('getDashboardStats recent orders error:', recentError)
      return res.status(500).json({ error: 'Failed to compute stats.' })
    }

    return res.json({
      total_products: totalProducts ?? 0,
      total_orders: totalOrders,
      total_customers: totalCustomers,
      total_revenue: totalRevenue,
      recent_orders: recentOrders,
    })
  } catch (err) {
    console.error('getDashboardStats error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getDashboardStats,
}
