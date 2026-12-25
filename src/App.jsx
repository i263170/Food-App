import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingCart, Star, Heart, Plus, Minus, Search, Flame, Leaf, Truck, Clock, MapPin, X, Check, Loader2, ShieldAlert, UserPlus, LogIn, History, Menu as MenuIcon, LogOut } from 'lucide-react'
import { supabase } from './lib/supabase'
import { api, apiEnabled } from './lib/api'
import LoginForm from './components/LoginForm'
import AdminDashboard from './components/AdminDashboard'

const STATIC_MENU = [
  { id:1, name:'Truffle Burger', cat:'Burgers', price:4200, rating:4.8, img:'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', tag:'Bestseller', kcal:680 },
  { id:2, name:'Margherita Pizza', cat:'Pizza', price:3500, rating:4.7, img:'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400', tag:'Veg', kcal:720 },
  { id:3, name:'Salmon Poke Bowl', cat:'Healthy', price:4400, rating:4.9, img:'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400', tag:'Healthy', kcal:420 },
  { id:4, name:'Spicy Ramen', cat:'Noodles', price:3700, rating:4.6, img:'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400', tag:'Spicy', kcal:560 },
  { id:5, name:'Chicken Tacos', cat:'Mexican', price:3200, rating:4.7, img:'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=400', tag:'Popular', kcal:490 },
  { id:6, name:'Berry Smoothie', cat:'Drinks', price:1800, rating:4.8, img:'https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=400', tag:'Fresh', kcal:210 },
  { id:7, name:'Chocolate Lava', cat:'Dessert', price:2300, rating:4.9, img:'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=400', tag:'Sweet', kcal:380 },
  { id:8, name:'Caesar Salad', cat:'Healthy', price:2800, rating:4.5, img:'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400', tag:'Light', kcal:310 },
]

const CATS = ['All','Burgers','Pizza','Healthy','Noodles','Mexican','Drinks','Dessert']

export default function App() {
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [cart, setCart] = useState([])
  const [open, setOpen] = useState(false)
  const [liked, setLiked] = useState({})
  const [ordered, setOrdered] = useState(false)
  const [menu, setMenu] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('menu')
  const [admin, setAdmin] = useState(false)
  const [session, setSession] = useState(null)
  const [history, setHistory] = useState([])
  const [authMode, setAuthMode] = useState('signin')
  const [voucher, setVoucher] = useState('')
  const [voucherApplied, setVoucherApplied] = useState(null)
  const [voucherError, setVoucherError] = useState('')
  const [feedbackFor, setFeedbackFor] = useState(null)
  const [feedbackRating, setFeedbackRating] = useState(5)
  const [feedbackReview, setFeedbackReview] = useState('')
  const [feedbackTags, setFeedbackTags] = useState([])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const loadMenu = async () => {
      if (apiEnabled()) {
        try {
          const data = await api.getMenu()
          setMenu(data || [])
        } catch {
          setMenu(STATIC_MENU)
        } finally {
          setLoading(false)
        }
        return
      }
      if (!import.meta.env.VITE_SUPABASE_URL || !supabase) {
        setMenu(STATIC_MENU)
        setLoading(false)
        return
      }
      try {
        const data = apiEnabled()
          ? await api.getMenu()
          : (await           supabase.from('menu_items').select('*').order('name')).data
        setMenu(data || STATIC_MENU)
      } catch {
        setMenu(STATIC_MENU)
      } finally {
        setLoading(false)
      }
    }
    loadMenu()
  }, [])

  useEffect(() => {
    if (!session) { setHistory([]); return }
    const loadHistory = async () => {
      const data = apiEnabled()
        ? await api.getOrders(session.user.email)
        : (await supabase.from('orders').select('*').order('created_at', { ascending: false })).data
      if (data) setHistory(data.filter(o => (o.customer_id === session.user.id) || (o.customer_email === session.user.email)))
    }
    loadHistory()
  }, [session])

  useEffect(() => {
    if (!session || !supabase || apiEnabled()) return
    const channel = supabase
      .channel('orders-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `customer_id=eq.${session.user.id}` },
        () => {
          supabase.from('orders').select('*').order('created_at', { ascending: false }).then(({ data }) => {
            if (data) setHistory(data.filter(o => o.customer_id === session.user.id))
          })
        })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [session])

  const items = useMemo(()=> menu.filter(m=>
    (cat==='All'||m.cat===cat) && m.name.toLowerCase().includes(q.toLowerCase())
  ),[menu,cat,q])

  const add = (m) => setCart(c=>{
    const i=c.find(x=>x.id===m.id)
    return i? c.map(x=>x.id===m.id?{...x,qty:x.qty+1}:x):[...c,{...m,qty:1}]
  })
  const dec = (id) => setCart(c=>c.map(x=>x.id===id?{...x,qty:x.qty-1}:x).filter(x=>x.qty>0))
  const total = cart.reduce((s,x)=>s+x.price*x.qty,0)
  const count = cart.reduce((s,x)=>s+x.qty,0)

  const pkr = (n)=> new Intl.NumberFormat('en-PK',{style:'currency',currency:'PKR',minimumFractionDigits:0}).format(n)

  const applyVoucher = async () => {
    if (!voucher.trim()) return
    setVoucherError('')
    try {
      if (supabase) {
        const { data } = await supabase.from('vouchers').select('*').eq('code', voucher.toUpperCase()).eq('active', true).single()
        if (data && total >= (data.min_order || 0)) {
          const discount = Math.min(Math.round(total * data.discount_percent / 100), data.max_discount || Infinity)
          setVoucherApplied({ ...data, discount })
        } else {
          setVoucherError('Invalid or inapplicable voucher')
        }
      } else {
        setVoucherError('Vouchers require Supabase')
      }
    } catch {
      setVoucherError('Invalid voucher code')
    }
  }

  const discount = voucherApplied?.discount || 0
  const deliveryFee = 150
  const tax = Math.round((total - discount) * 0.05)
  const grandTotal = total - discount + deliveryFee + tax

  const checkout = async () => {
    if (!cart.length) return
    if (!session) { setOpen(false); setView('login'); return }
    setOpen(false)
      try {
        if (apiEnabled()) {
          await api.createOrder({
            customer_name: session.user.user_metadata?.full_name || session.user.email,
            customer_email: session.user.email,
            total,
            items_count: count,
            items: cart.map(x => ({ name: x.name, qty: x.qty, price: x.price }))
          })
        } else if (supabase) {
          const { data: order, error } = await supabase.from('orders').insert([{
            customer_id: session.user.id,
            customer_name: session.user.user_metadata?.full_name || session.user.email,
            customer_email: session.user.email,
          subtotal: total,
          delivery_fee: deliveryFee,
          tax,
          discount,
          total: grandTotal,
            status: 'pending',
            payment_method: 'cod'
          }]).select().single()
          if (error) throw error
          if (order) {
            await supabase.from('order_items').insert(
              cart.map(x => ({
                order_id: order.id,
                menu_item_id: x.id,
                name: x.name,
                price: x.price,
                qty: x.qty
              }))
            )
          }
        }
      } catch {}
    setOrdered(true)
    setCart([])
    setTimeout(()=>setOrdered(false),2600)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  if (view === 'admin') {
    if (!admin) return <LoginForm onLogin={()=>setAdmin(true)} onBack={()=>setView('menu')}/>
    return <AdminDashboard onLogout={()=>{setAdmin(false);setView('menu')}}/>
  }

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-rose-50 to-amber-50">
        <LoginForm mode={authMode} onModeChange={setAuthMode} onBack={()=>setView('menu')} onSuccess={()=>{setView('menu')}}/>
      </div>
    )
  }

  if (view === 'history') {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <nav className="bg-white border-b shadow-sm sticky top-0 z-20">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="font-black text-xl text-orange-600 flex items-center gap-2"><History size={20}/> My Orders</div>
            <div className="flex items-center gap-3">
              <button onClick={()=>setView('menu')} className="text-sm text-orange-600 font-semibold">Back</button>
              <button onClick={signOut} className="text-sm text-red-600 font-semibold flex items-center gap-1 hover:underline"><LogOut size={16}/> Logout</button>
            </div>
          </div>
        </nav>
        <div className="max-w-4xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-black mb-4">Order History</h1>
          {history.length===0 && <div className="bg-white rounded-2xl p-10 text-center text-gray-500 shadow-sm">No orders yet. <button onClick={()=>setView('menu')} className="text-orange-600 font-semibold">Start ordering</button></div>}
          <div className="space-y-4">
            {history.map(o=>(
              <div key={o.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-bold">{new Date(o.created_at).toLocaleString()}</div>
                    <div className="text-sm text-gray-500">{o.items_count || 0} items</div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-lg text-orange-500">{pkr(o.total)}</div>
                    <span className="px-2 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold">{o.status || 'preparing'}</span>
                  </div>
                </div>
                {Array.isArray(o.items) && (
                  <div className="mt-3 text-sm text-gray-600">
                    {o.items.map((it,i)=>(<span key={i} className="inline-block mr-3">{it.name} x{it.qty}</span>))}
                  </div>
                )}
                {o.status === 'delivered' && (
                  <div className="mt-3 pt-3 border-t">
                    <button onClick={()=>setFeedbackFor(o)} className="text-sm text-orange-600 font-semibold">Leave a review</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-rose-50 to-amber-50 text-gray-800">
      <motion.nav initial={{y:-60,opacity:0}} animate={{y:0,opacity:1}} transition={{duration:.6}}
        className="sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b border-orange-100">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <motion.div whileHover={{scale:1.05}} onClick={()=>setView('menu')} className="cursor-pointer flex items-center gap-2 font-black text-2xl">
            <span className="bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-2xl px-3 py-1 shadow-lg">F</span>
            <span className="bg-gradient-to-r from-orange-500 to-rose-500 bg-clip-text text-transparent">Foodie</span>
          </motion.div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1 text-sm text-gray-500"><MapPin size={14}/><span>123 Main St</span></div>
            <motion.button whileTap={{scale:.9}} onClick={()=>setOpen(true)}
              className="relative bg-gradient-to-r from-orange-500 to-rose-500 text-white px-4 py-2 rounded-full font-semibold shadow-lg flex items-center gap-2">
              <ShoppingCart size={18}/><span className="hidden sm:inline">Cart</span>
              {count>0 && <motion.span initial={{scale:0}} animate={{scale:1}}
                className="absolute -top-2 -right-2 bg-amber-400 text-black text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow">{count}</motion.span>}
            </motion.button>
            <motion.button whileTap={{scale:.9}} onClick={()=>setView('history')} className="text-sm font-semibold text-orange-600 flex items-center gap-1 hover:underline">
              <History size={16}/> Orders
            </motion.button>
            <motion.button whileTap={{scale:.9}} onClick={()=>setView('login')} className="text-sm font-semibold text-orange-600 flex items-center gap-1 hover:underline">
              {session ? <UserPlus size={16}/> : <LogIn size={16}/>} {session ? 'Account' : 'Login'}
            </motion.button>
            <motion.button whileTap={{scale:.9}} onClick={()=>setView('admin')} className="text-sm font-semibold text-gray-500 flex items-center gap-1 hover:underline">
              <ShieldAlert size={16}/> Admin
            </motion.button>
          </div>
        </div>
      </motion.nav>

      <section className="max-w-6xl mx-auto px-4 pt-8 pb-4 grid md:grid-cols-2 gap-6 items-center">
        <motion.div initial={{x:-40,opacity:0}} animate={{x:0,opacity:1}} transition={{duration:.7}}>
          <motion.span initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.3}}
            className="inline-flex items-center gap-1 bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-sm font-semibold">
            <Flame size={14}/> Hot & Fresh daily
          </motion.span>
          <h1 className="text-4xl md:text-6xl font-black mt-3 leading-tight">
            Craving something <span className="bg-gradient-to-r from-orange-500 to-rose-500 bg-clip-text text-transparent">delicious?</span>
          </h1>
          <p className="text-gray-600 mt-3 text-lg">Order from 500+ restaurants. Delivered in 30 mins or less.</p>
          <div className="flex gap-3 mt-5">
            <motion.button whileHover={{scale:1.05}} whileTap={{scale:.95}}
              className="bg-gradient-to-r from-orange-500 to-rose-500 text-white px-6 py-3 rounded-full font-bold shadow-xl">
              Order Now
            </motion.button>
            <motion.button whileHover={{scale:1.05}} whileTap={{scale:.95}}
              className="border-2 border-orange-300 text-orange-600 px-6 py-3 rounded-full font-bold">
              Explore Menu
            </motion.button>
          </div>
          <div className="flex gap-6 mt-6 text-sm">
            {[['30 min','Delivery'],['4.9★','Rating'],['500+','Restaurants']].map(([a,b])=>(
              <div key={b}><div className="font-black text-xl text-orange-500">{a}</div><div className="text-gray-500">{b}</div></div>
            ))}
          </div>
        </motion.div>
        <motion.div initial={{scale:.8,opacity:0}} animate={{scale:1,opacity:1}} transition={{duration:.8,delay:.2}}
          className="relative hidden md:block">
          <motion.img
            animate={{y:[0,-12,0]}} transition={{duration:4,repeat:Infinity,ease:'easeInOut'}}
            src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=700" className="rounded-3xl shadow-2xl w-full h-80 object-cover"/>
          <motion.div animate={{rotate:360}} transition={{duration:20,repeat:Infinity,ease:'linear'}}
            className="absolute -bottom-4 -right-4 bg-white rounded-full p-3 shadow-xl">
            <Flame className="text-orange-500" size={32}/>
          </motion.div>
        </motion.div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-3 gap-3">
        {[
          {icon:Truck,title:'Fast Delivery',desc:'30 min avg'},
          {icon:Leaf,title:'Fresh Ingredients',desc:'Farm to table'},
          {icon:Clock,title:'Live Tracking',desc:'Real-time updates'},
        ].map((f,i)=>(
          <motion.div key={f.title} initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:.1*i}}
            whileHover={{y:-4}} className="bg-white rounded-2xl p-4 shadow-md text-center">
            <f.icon className="mx-auto text-orange-500" size={28}/>
            <div className="font-bold mt-2 text-sm">{f.title}</div>
            <div className="text-xs text-gray-500">{f.desc}</div>
          </motion.div>
        ))}
      </section>

      <section className="max-w-6xl mx-auto px-4 py-4 sticky top-16 z-30 bg-gradient-to-br from-orange-50/80 via-rose-50/80 to-amber-50/80 backdrop-blur">
        <div className="flex gap-3 items-center">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search dishes..."
              className="w-full pl-10 pr-4 py-3 rounded-full bg-white shadow-md focus:outline-none focus:ring-2 focus:ring-orange-400"/>
          </div>
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          {CATS.map(c=>(
            <motion.button key={c} whileTap={{scale:.9}} onClick={()=>setCat(c)}
              className={`px-4 py-2 rounded-full whitespace-nowrap font-semibold text-sm transition ${
                cat===c?'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow':'bg-white text-gray-600'}`}>
              {c}
            </motion.button>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {loading && (
          <div className="col-span-full flex justify-center py-20"><Loader2 className="w-10 h-10 text-orange-500 animate-spin"/></div>
        )}
        {!loading && items.length===0 && (
          <div className="col-span-full text-center py-20 text-gray-500">No dishes found</div>
        )}
        <AnimatePresence>
          {items.map((m,i)=>(
            <motion.div key={m.id} layout initial={{opacity:0,scale:.9}} animate={{opacity:1,scale:1}}
              exit={{opacity:0,scale:.9}} transition={{duration:.3,delay:i*.05}}
              whileHover={{y:-6}} className="bg-white rounded-3xl overflow-hidden shadow-lg group">
              <div className="relative">
                <img src={m.img} alt={m.name} className="w-full h-44 object-cover group-hover:scale-110 transition duration-500"/>
                <motion.button whileTap={{scale:.8}} onClick={()=>setLiked(l=>({...l,[m.id]:!l[m.id]}))}
                  className="absolute top-3 right-3 bg-white/90 rounded-full p-2 shadow">
                  <Heart size={16} className={liked[m.id]?'fill-rose-500 text-rose-500':'text-gray-400'}/>
                </motion.button>
                <span className="absolute top-3 left-3 bg-amber-400 text-black text-xs font-bold px-2 py-1 rounded-full">{m.tag}</span>
              </div>
              <div className="p-4">
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-lg leading-tight">{m.name}</h3>
                  <div className="flex items-center gap-1 text-amber-500 text-sm font-semibold"><Star size={14} fill="currentColor"/>{m.rating}</div>
                </div>
                <div className="text-xs text-gray-500 mt-1">{m.kcal} kcal · {m.cat}</div>
                <div className="flex items-center justify-between mt-3">
                  <span className="font-black text-xl text-orange-500">{pkr(m.price)}</span>
                  <motion.button whileTap={{scale:.85}} onClick={()=>add(m)}
                    className="bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-full p-2 shadow-lg">
                    <Plus size={18}/>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </section>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              onClick={()=>setOpen(false)} className="fixed inset-0 bg-black/40 z-40"/>
            <motion.aside initial={{x:'100%'}} animate={{x:0}} exit={{x:'100%'}} transition={{type:'spring',damping:25}}
              className="fixed right-0 top-0 h-full w-full sm:w-96 bg-white z-50 shadow-2xl flex flex-col">
              <div className="p-5 border-b flex justify-between items-center">
                <h2 className="font-black text-xl">Your Cart</h2>
                <button onClick={()=>setOpen(false)}><X/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {cart.length===0 && <div className="text-center text-gray-400 mt-20">Cart is empty 🛒</div>}
                {cart.map(x=>(
                  <motion.div key={x.id} layout className="flex gap-3 items-center bg-orange-50 rounded-2xl p-3">
                    <img src={x.img} className="w-14 h-14 rounded-xl object-cover"/>
                    <div className="flex-1">
                      <div className="font-semibold text-sm">{x.name}</div>
                      <div className="text-orange-500 font-bold text-sm">{pkr(x.price*x.qty)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={()=>dec(x.id)} className="bg-white rounded-full p-1 shadow"><Minus size={14}/></button>
                      <span className="font-bold">{x.qty}</span>
                      <button onClick={()=>add(x)} className="bg-white rounded-full p-1 shadow"><Plus size={14}/></button>
                    </div>
                  </motion.div>
                ))}
              </div>
              {cart.length>0 && (
                <div className="p-5 border-t">
                  <div className="flex gap-2 mb-3">
                    <input value={voucher} onChange={e=>setVoucher(e.target.value)} placeholder="Voucher code"
                      className="flex-1 px-3 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-400 outline-none text-sm"/>
                    <button onClick={applyVoucher} className="px-4 py-2 rounded-xl bg-orange-100 text-orange-700 font-semibold text-sm">Apply</button>
                  </div>
                  {voucherError && <div className="text-xs text-red-600 mb-2">{voucherError}</div>}
                  {voucherApplied && <div className="text-xs text-green-600 mb-2">Voucher {voucherApplied.code} applied: -{pkr(discount)}</div>}
                  <div className="space-y-1 text-sm mb-3">
                    <div className="flex justify-between"><span>Subtotal</span><span>{pkr(total)}</span></div>
                    {discount>0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-{pkr(discount)}</span></div>}
                    <div className="flex justify-between"><span>Delivery Fee</span><span>{pkr(deliveryFee)}</span></div>
                    <div className="flex justify-between"><span>Tax (5%)</span><span>{pkr(tax)}</span></div>
                    <div className="flex justify-between font-black text-lg pt-2 border-t"><span>Total</span><span className="text-orange-500">{pkr(grandTotal)}</span></div>
                  </div>
                  <motion.button whileTap={{scale:.95}} onClick={checkout}
                    className="w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white py-3 rounded-full font-bold shadow-lg">
                    Place Order (COD)
                  </motion.button>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {ordered && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
            <motion.div initial={{scale:.5}} animate={{scale:1}} exit={{scale:.5}}
              className="bg-white rounded-3xl p-8 text-center shadow-2xl">
              <motion.div initial={{scale:0}} animate={{scale:1}} transition={{delay:.2,type:'spring'}}
                className="mx-auto w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
                <Check className="text-green-500" size={40}/>
              </motion.div>
              <h3 className="font-black text-2xl mt-4">Order Placed!</h3>
              <p className="text-gray-500 mt-1">Your food is on the way 🛵</p>
              <button onClick={()=>{setOrdered(false); setView('history')}} className="mt-4 text-sm text-orange-600 font-semibold">View Orders</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {feedbackFor && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <motion.div initial={{scale:.5}} animate={{scale:1}} exit={{scale:.5}}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
              <h3 className="font-black text-xl mb-3">Rate your order</h3>
              <div className="flex gap-2 mb-4">
                {[1,2,3,4,5].map(n=>(
                  <button key={n} onClick={()=>setFeedbackRating(n)} className={`text-2xl ${n<=feedbackRating?'text-amber-400':'text-gray-300'}`}>★</button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {['Hot Food','Fast Delivery','Great Packaging','Tasty','Good Value'].map(t=>(
                  <button key={t} onClick={()=>setFeedbackTags(tags=>tags.includes(t)?tags.filter(x=>x!==t):[...tags,t])}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${feedbackTags.includes(t)?'bg-orange-500 text-white border-orange-500':'bg-white text-gray-600 border-gray-200'}`}>{t}</button>
                ))}
              </div>
              <textarea value={feedbackReview} onChange={e=>setFeedbackReview(e.target.value)} placeholder="Write a review (optional)"
                className="w-full p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-400 outline-none text-sm mb-4" rows={3}/>
              <div className="flex gap-3">
                <button onClick={async ()=>{
                  try {
                    if (supabase) {
                      await supabase.from('feedback').insert([{
                        order_id: feedbackFor.id,
                        customer_id: session?.user?.id,
                        customer_name: session?.user?.user_metadata?.full_name || session?.user?.email,
                        rating: feedbackRating,
                        review: feedbackReview,
                        tags: feedbackTags
                      }])
                    }
                  } catch {}
                  setFeedbackFor(null); setFeedbackReview(''); setFeedbackTags([])
                }} className="flex-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white py-3 rounded-xl font-bold shadow-lg">Submit</button>
                <button onClick={()=>setFeedbackFor(null)} className="px-4 py-3 rounded-xl border border-gray-200 font-semibold text-gray-600">Cancel</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="text-center text-gray-400 text-sm py-8">
        © 2026 Foodie · Prices in PKR
      </footer>
    </div>
  )
}
