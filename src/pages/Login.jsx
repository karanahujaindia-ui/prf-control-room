import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <div className="app-shell" style={{ justifyContent: 'center', padding: '0 20px' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div className="eyebrow" style={{ fontSize: 12, marginBottom: 6 }}>Punch Ratna Fasteners</div>
        <h1 style={{ fontFamily: 'var(--font-display)', textTransform: 'uppercase', fontSize: 26, margin: 0 }}>
          Control Room
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="card">
        {error && <div className="error-banner">{error}</div>}
        <div className="field">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@prf.com" />
        </div>
        <div className="field">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
        </div>
        <button className="btn" type="submit" disabled={loading} style={{ width: '100%' }}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="eyebrow" style={{ textAlign: 'center', marginTop: 16 }}>
        Accounts are created by control room admin. Contact IT if you don't have one.
      </p>
    </div>
  )
}
