const BASE = import.meta.env.VITE_API_URL || ''

const authHeader = () => ({ 'Content-Type': 'application/json' })

const adminHeaders = () => ({
  'Content-Type': 'application/json',
  'x-admin-token': localStorage.getItem('foodie_admin_token') || ''
})

async function request(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts)
  if (!res.ok) throw new Error((await res.json()).error || 'Request failed')
  return res.json()
}

export const api = {
  getMenu: () => request('/api/menu'),
  createItem: (item) => request('/api/menu', { method: 'POST', headers: adminHeaders(), body: JSON.stringify(item) }),
  updateItem: (id, item) => request(`/api/menu/${id}`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify(item) }),
  deleteItem: (id) => request(`/api/menu/${id}`, { method: 'DELETE', headers: adminHeaders() }),
  createOrder: (order) => request('/api/orders', { method: 'POST', headers: authHeader(), body: JSON.stringify(order) }),
  getOrders: (email) => request(`/api/orders${email ? `?email=${encodeURIComponent(email)}` : ''}`),
  updateOrderStatus: (id, status) => request(`/api/orders/${id}/status`, { method: 'PUT', headers: adminHeaders(), body: JSON.stringify({ status }) }),
  setAdminToken: (t) => localStorage.setItem('foodie_admin_token', t)
}

export const apiEnabled = () => Boolean(import.meta.env.VITE_API_URL)
