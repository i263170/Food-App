import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { ShieldAlert, LogOut, ArrowLeft, UserPlus } from 'lucide-react'

export default function LoginForm({ onLogin, onBack, onSuccess, mode = 'signin', onModeChange }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isSignup = mode === 'signup'

  const [lockedUntil, setLockedUntil] = useState(0)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const recordAttempt = async (success) => {
    try {
      if (supabase) await supabase.from('login_attempts').insert([{ email, success }])
    } catch {}
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (Date.now() < lockedUntil) return
    const key = `attempts_${email}`
    const raw = localStorage.getItem(key)
    const attempts = raw ? JSON.parse(raw) : []
    const recent = attempts.filter(t => Date.now() - t < 15 * 60 * 1000)
    if (recent.length >= 5) {
      const until = recent[0] + 15 * 60 * 1000
      setLockedUntil(until)
      setError('Too many failed attempts. Try again later.')
      return
    }
    setLoading(true)
    setError('')
    if (!supabase) { setError('Supabase not configured'); setLoading(false); return }
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } }
        })
        if (error) throw error
        if (data.session) {
          onLogin?.(); onSuccess?.()
        } else {
          setError('Account created. Please check your email to verify, then sign in.')
          onModeChange?.('signin')
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password })
        if (err) {
          recent.push(Date.now())
          localStorage.setItem(key, JSON.stringify(recent))
          await recordAttempt(false)
          throw err
        }
        localStorage.removeItem(key)
        await recordAttempt(true)
        onLogin?.(); onSuccess?.()
      }
    } catch (e) {
      setError(e.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const remaining = Math.max(0, Math.ceil((lockedUntil - now) / 1000))
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } }
        })
        if (error) throw error
        if (data.session) {
          onLogin?.()
          onSuccess?.()
        } else {
          setError('Account created. Please check your email to verify, then sign in.')
          onModeChange?.('signin')
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password })
        if (err) throw err
        onLogin?.()
        onSuccess?.()
      }
    } catch (e) {
      setError(e.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-rose-50 to-amber-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-8"
      >
        <div className="text-center mb-8">
          <ShieldAlert className="mx-auto w-12 h-12 text-orange-500 mb-3"/>
          <h2 className="text-2xl font-black">{isSignup ? 'Create Account' : 'Customer Login'}</h2>
          <p className="text-gray-500 mt-1">{isSignup ? 'Join Foodie and order your favorite meals' : 'Sign in to track your orders'}</p>
        </div>
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-100">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
                placeholder="Your name"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading || remaining > 0}
            className="w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white py-3 rounded-xl font-bold shadow-lg disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <LogOut size={18}/> {remaining > 0 ? `Locked (${remaining}s)` : (isSignup ? 'Sign Up' : 'Sign In')}
          </button>
        </form>
        <button
          onClick={() => onModeChange?.(isSignup ? 'signin' : 'signup')}
          className="mt-4 text-sm text-orange-600 font-semibold flex items-center justify-center gap-1"
        >
          <UserPlus size={16}/> {isSignup ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
        </button>
        <button onClick={onBack} className="mt-2 text-sm text-gray-500 font-semibold flex items-center justify-center gap-1">
          <ArrowLeft size={14}/> Back to Foodie
        </button>
      </motion.div>
    </div>
  )
}
