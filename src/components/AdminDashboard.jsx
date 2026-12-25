import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { api, apiEnabled } from '../lib/api'
import { DollarSign, Users, Clock, X, Trash2, Edit2, Plus, LogOut, ShoppingBag } from 'lucide-react'

export default function AdminDashboard({ onLogout }) {
  const [menu, setMenu] = useState([])
  const [orders, setOrders] = useState([])
  const [view, setView] = useState('orders')
  const [item, setItem] = useState({ name: '', cat: '', price: '', img: '', tag: '', kcal: '' })
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !supabase) return
    setUploading(true)
    try {
      const ext = file.name.split('.').pop()
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error } = await supabase.storage.from('menu-images').upload(path, file)
      if (error) throw error
      const { data } = supabase.storage.from('menu-images').getPublicUrl(path)
      setItem(i => ({ ...i, img: data.publicUrl }))
    } catch (e) {
      setError(e.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const load = async () => {
    try {
      const run = async () => {
        if (apiEnabled()) {
          const [m, o] = await Promise.all([api.getMenu(), api.getOrders()])
          return [m, o]
        }
        if (!supabase) return [[], []]
        const [m, o] = await Promise.all([
          supabase.from('menu_items').select('*').order('created_at', { ascending: false }),
          supabase.from('orders').select('*').order('created_at', { ascending: false }),
        ])
        return [m.data || [], o.data || []]
      }
      const [menuData, ordersData] = await run()
      setMenu(menuData || [])
      setOrders(ordersData || [])
    } catch (e) {
      setError(e.message || 'Load failed')
    } finally {
      setLoading(false)
    }
  }

  const saveItem = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        name: item.name, cat: item.cat, price: Number(item.price), img: item.img, tag: item.tag, kcal: Number(item.kcal)
      }
      if (apiEnabled()) {
        if (editing) await api.updateItem(editing, payload)
        else await api.createItem(payload)
      } else if (supabase) {
        if (editing) {
          const { error } = await supabase.from('menu').update(payload).eq('id', editing)
          if (error) throw error
        } else {
          const { error } = await supabase.from('menu').insert([payload])
          if (error) throw error
        }
      }
      setItem({ name: '', cat: '', price: '', img: '', tag: '', kcal: '' })
      setEditing(null)
      load()
    } catch (e) {
      setError(e.message || 'Save failed')
    }
  }

  const updateStatus = async (id, status) => {
    try {
      if (apiEnabled()) await api.updateOrderStatus(id, status)
      else if (supabase) {
        const { error } = await supabase.from('orders').update({ status }).eq('id', id)
        if (error) throw error
      }
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  const deleteItem = async (id) => {
    if (!window.confirm('Delete this dish?')) return
    try {
      if (apiEnabled()) await api.deleteItem(id)
      else {
        const { error } = await supabase.from('menu').delete().eq('id', id)
        if (error) throw error
      }
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total || 0), 0)

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <nav className="bg-white border-b shadow-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-xl text-orange-600">
            <ShoppingBag size={20}/> Foodie Admin
          </div>
          <div className="flex items-center gap-3">
            <button onClick={onLogout} className="text-sm text-red-600 font-semibold flex items-center gap-1 hover:underline">
              <LogOut size={16}/> Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className="text-2xl font-black">Admin Dashboard</h1>
            <p className="text-gray-500">Manage dishes and orders</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setView('orders')} className={`px-4 py-2 rounded-xl font-semibold transition ${view === 'orders' ? 'bg-orange-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
              <Clock size={16}/> Orders ({orders.length})
            </button>
            <button onClick={() => setView('menu')} className={`px-4 py-2 rounded-xl font-semibold transition ${view === 'menu' ? 'bg-orange-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
              <DollarSign size={16}/> Menu ({menu.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-gray-500 text-sm font-semibold uppercase tracking-wide">Total Revenue</div>
            <div className="text-2xl font-black mt-1">₨{totalRevenue.toLocaleString()}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-gray-500 text-sm font-semibold uppercase tracking-wide">Total Orders</div>
            <div className="text-2xl font-black mt-1">{orders.length}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-gray-500 text-sm font-semibold uppercase tracking-wide">Dishes</div>
            <div className="text-2xl font-black mt-1">{menu.length}</div>
          </div>
        </div>

        {view === 'orders' ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-bold">Orders</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">Customer</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">Items</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">Total</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">Status</th>
                    <th className="px-4 py-3 text-sm font-semibold text-gray-600">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{o.customer_name || 'Guest'}</td>
                      <td className="px-4 py-3 text-sm">{o.items_count || 0} items</td>
                      <td className="px-4 py-3 text-sm font-semibold">₨{Number(o.total || 0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm">
                        <select
                          value={o.status || 'preparing'}
                          onChange={(e) => updateStatus(o.id, e.target.value)}
                          className="px-2 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold border-0 outline-none"
                        >
                          <option value="preparing">preparing</option>
                          <option value="delivering">delivering</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">{new Date(o.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-500">No orders yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
              <h3 className="font-bold mb-4">{editing ? 'Edit Dish' : 'Add Dish'}</h3>
              <form onSubmit={saveItem} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-sm font-semibold mb-1">Name</label>
                  <input required value={item.name} onChange={e => setItem({ ...item, name: e.target.value })} className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Category</label>
                  <input required value={item.cat} onChange={e => setItem({ ...item, cat: e.target.value })} className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Price (PKR)</label>
                  <input required type="number" value={item.price} onChange={e => setItem({ ...item, price: e.target.value })} className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-sm font-semibold mb-1">Image URL</label>
                  <input value={item.img} onChange={e => setItem({ ...item, img: e.target.value })} className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-orange-500 outline-none" placeholder="https://..." />
                  <div className="mt-2">
                    <label className="text-xs text-gray-500">Or upload image:</label>
                    <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading}
                      className="block mt-1 text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:bg-orange-100 file:text-orange-700 file:font-semibold"/>
                    {uploading && <span className="text-xs text-orange-600">Uploading...</span>}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Tag</label>
                  <input value={item.tag} onChange={e => setItem({ ...item, tag: e.target.value })} className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Kcal</label>
                  <input type="number" value={item.kcal} onChange={e => setItem({ ...item, kcal: e.target.value })} className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div className="col-span-full flex gap-3">
                  <button type="submit" className="flex-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white py-3 rounded-xl font-bold shadow-lg">
                    {editing ? 'Update' : 'Add'}
                  </button>
                  {editing && (
                    <button type="button" onClick={() => setEditing(null)} className="px-4 py-3 rounded-xl border border-gray-200 font-semibold text-gray-600">Cancel</button>
                  )}
                </div>
              </form>
              {error && <div className="mt-3 p-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-4 border-b flex justify-between items-center">
                <h3 className="font-bold">Menu</h3>
                <button onClick={() => setEditing(null)} className="text-sm text-orange-600 font-semibold">Clear</button>
              </div>
              <div className="divide-y divide-gray-100">
                {menu.map(m => (
                  <div key={m.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                    <div className="flex items-center gap-4">
                      <img src={m.img || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=100'} className="w-14 h-14 rounded-xl object-cover"/>
                      <div className="flex-1">
                        <div className="font-semibold">{m.name}</div>
                        <div className="text-xs text-gray-500">{m.cat} • ₨{m.price}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setItem({ name: m.name, cat: m.cat, price: String(m.price), img: m.img, tag: m.tag, kcal: String(m.kcal) }); setEditing(m.id) }} className="p-2 text-gray-500 hover:text-orange-600"><Edit2 size={18}/></button>
                      <button onClick={() => deleteItem(m.id)} className="p-2 text-gray-500 hover:text-red-600"><Trash2 size={18}/></button>
                    </div>
                  </div>
                ))}
                {menu.length === 0 && <div className="p-10 text-center text-gray-500">No dishes</div>}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
