import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { Ship, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const { signIn, user, profile, loading: authLoading } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      navigate(profile?.role === 'admin' ? '/admin' : '/home', { replace: true })
    }
  }, [user, profile, authLoading, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) return toast.warning('Please fill in all fields')
    setLoading(true)
    try {
      await signIn(email, password)
      toast.success('Welcome back!')
    } catch (err) {
      toast.error(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-hero">
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,marginBottom:8}}>
          <Ship size={36} strokeWidth={2} />
        </div>
        <div className="auth-logo">Ship2Door</div>
        <p className="auth-tagline">Manila ↔ Bohol Delivery Service</p>
      </div>
      <div className="auth-wave" />
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Welcome Back</h2>
        <div className="input-group">
          <label className="input-label">Email Address</label>
          <input className="input" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} id="login-email" />
        </div>
        <div className="input-group">
          <label className="input-label">Password</label>
          <div style={{position:'relative'}}>
            <input className="input" type={showPass ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} id="login-password" style={{paddingRight:44}} />
            <button type="button" onClick={() => setShowPass(!showPass)} style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',color:'var(--text-tertiary)',cursor:'pointer'}}>
              {showPass ? <EyeOff size={18}/> : <Eye size={18}/>}
            </button>
          </div>
        </div>
        <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading} id="login-submit">
          {loading ? <div className="loading-spinner" style={{width:20,height:20,borderWidth:2}} /> : 'Sign In'}
        </button>
        <div className="auth-footer">
          Don't have an account? <Link to="/signup">Create Account</Link>
        </div>
      </form>
    </div>
  )
}
