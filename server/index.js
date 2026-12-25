import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const ADMIN_TOKEN = process.env.ADMIN_TOKEN

const requireAdmin = (req, res, next) => {
  if (req.get('x-admin-token') !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  next()
}

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.get('/api/menu', async (_req, res) => {
  const { data, error } = await supabase.from('menu_items').select('*').order('name')
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

app.post('/api/menu', requireAdmin, async (req, res) => {
  const { name, cat, price, img, tag, kcal } = req.body
  if (!name || !cat || price === undefined) {
    return res.status(400).json({ error: 'name, cat and price are required' })
  }
  const { data, error } = await supabase.from('menu_items').insert([{
    name, cat, price: Number(price), img, tag, kcal: kcal ? Number(kcal) : null
  }]).select()
  if (error) return res.status(500).json({ error: error.message })
  res.json(data[0])
})

app.put('/api/menu/:id', requireAdmin, async (req, res) => {
  const { name, cat, price, img, tag, kcal } = req.body
  const { data, error } = await supabase.from('menu_items')
    .update({ name, cat, price: Number(price), img, tag, kcal: kcal ? Number(kcal) : null })
    .eq('id', req.params.id)
    .select()
  if (error) return res.status(500).json({ error: error.message })
  res.json(data[0])
})

app.delete('/api/menu/:id', requireAdmin, async (req, res) => {
  const { error } = await supabase.from('menu_items').delete().eq('id', req.params.id)
  if (error) return res.status(500).json({ error: error.message })
  res.json({ ok: true })
})

app.post('/api/orders', async (req, res) => {
  const { customer_name, customer_email, total, items_count, status, items } = req.body
  if (!total || !items_count) return res.status(400).json({ error: 'total and items_count required' })
  const { data, error } = await supabase.from('orders').insert([{
    customer_name, customer_email, total: Number(total), items_count: Number(items_count),
    status: status || 'preparing', items
  }]).select()
  if (error) return res.status(500).json({ error: error.message })
  res.json(data[0])
})

app.get('/api/orders', async (req, res) => {
  const email = req.query.email
  let query = supabase.from('orders').select('*').order('created_at', { ascending: false })
  if (email) query = query.eq('customer_email', email)
  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

app.put('/api/orders/:id/status', requireAdmin, async (req, res) => {
  const { status } = req.body
  const { data, error } = await supabase.from('orders')
    .update({ status })
    .eq('id', req.params.id)
    .select()
  if (error) return res.status(500).json({ error: error.message })
  res.json(data[0])
})

const PORT = process.env.PORT || 4000
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`))
