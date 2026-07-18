import { Fragment, useEffect, useState } from 'react'
import { getOrders, updateOrderStatus } from '../services/mockApi'
import './Orders.css'

const STATUSES = ['processing', 'shipped', 'delivered', 'cancelled']

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    getOrders().then((o) => {
      setOrders([...o].sort((a, b) => new Date(b.date) - new Date(a.date)))
      setLoading(false)
    })
  }, [])

  const handleStatusChange = async (id, status) => {
    const updated = await updateOrderStatus(id, status)
    setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)))
  }

  return (
    <div>
      <div className="page-header">
        <h1>Orders</h1>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-state">Loading orders…</div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th></th><th>Order ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <Fragment key={o.id}>
                    <tr className="orders-row" onClick={() => setExpanded(expanded === o.id ? null : o.id)}>
                      <td className="orders-expand-icon">{expanded === o.id ? '−' : '+'}</td>
                      <td>{o.id}</td>
                      <td>{o.customer}</td>
                      <td>{new Date(o.date).toLocaleDateString('en-IN')}</td>
                      <td>₹{o.total.toLocaleString('en-IN')}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          className="orders-status-select"
                          value={o.status}
                          onChange={(e) => handleStatusChange(o.id, e.target.value)}
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                    {expanded === o.id && (
                      <tr className="orders-detail-row">
                        <td colSpan={6}>
                          <div className="orders-detail">
                            <div>
                              <h4>Customer</h4>
                              <p>{o.customer}</p>
                              <p>{o.phone}</p>
                              <p>{o.address}, {o.pincode}</p>
                            </div>
                            <div>
                              <h4>Items</h4>
                              {o.items.map((item, i) => (
                                <p key={i}>{item.name} × {item.qty} — ₹{(item.price * item.qty).toLocaleString('en-IN')}</p>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
