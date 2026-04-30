import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { Ship, Eye, EyeOff, ChevronLeft } from 'lucide-react'

export default function SignupPage() {
  const [form, setForm] = useState({ full_name:'', email:'', password:'', phone:'', city:'Bohol', address:'' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const { signUp, user, profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  // Redirect if already logged in
  useEffect(() => {
    if (user && profile) {
      navigate(profile.role === 'admin' ? '/admin' : '/home', { replace: true })
    }
  }, [user, profile, navigate])

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.full_name || !form.email || !form.password) return toast.warning('Please fill in required fields')
    if (form.password.length < 6) return toast.warning('Password must be at least 6 characters')
    setLoading(true)
    try {
      await signUp(form.email, form.password, { full_name: form.full_name, phone: form.phone })
      toast.success('Account created successfully!')
    } catch (err) {
      toast.error(err.message || 'Signup failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-hero" style={{padding:'40px 24px 24px'}}>
        <Link to="/login" style={{position:'absolute',left:16,top:20,color:'#fff'}}><ChevronLeft size={24}/></Link>
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,marginBottom:4}}>
          <Ship size={28} strokeWidth={2} />
        </div>
        <div className="auth-logo" style={{fontSize:'1.5rem'}}>Ship2Door</div>
        <p className="auth-tagline">Create your account</p>
      </div>
      <div className="auth-wave" style={{height:'65%'}} />
      <form className="auth-form" onSubmit={handleSubmit} style={{paddingTop:16}}>
        <div className="input-group">
          <label className="input-label">Full Name *</label>
          <input className="input" placeholder="Juan Dela Cruz" value={form.full_name} onChange={e => update('full_name', e.target.value)} id="signup-name" />
        </div>
        <div className="input-group">
          <label className="input-label">Email Address *</label>
          <input className="input" type="email" placeholder="you@example.com" value={form.email} onChange={e => update('email', e.target.value)} id="signup-email" />
        </div>
        <div className="input-group">
          <label className="input-label">Password *</label>
          <div style={{position:'relative'}}>
            <input className="input" type={showPass ? 'text' : 'password'} placeholder="Min 6 characters" value={form.password} onChange={e => update('password', e.target.value)} id="signup-password" style={{paddingRight:44}} />
            <button type="button" onClick={() => setShowPass(!showPass)} style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',color:'var(--text-tertiary)',cursor:'pointer'}}>
              {showPass ? <EyeOff size={18}/> : <Eye size={18}/>}
            </button>
          </div>
        </div>
        <div className="input-group">
          <label className="input-label">Phone Number</label>
          <input className="input" type="tel" placeholder="09XX XXX XXXX" value={form.phone} onChange={e => update('phone', e.target.value)} id="signup-phone" />
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <div className="input-group">
            <label className="input-label">City</label>
            <select className="input" value={form.city} onChange={e => update('city', e.target.value)} id="signup-city">
              <option>Bohol</option><option>Manila</option><option>Other</option>
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Address</label>
            <input className="input" placeholder="Barangay/Street" value={form.address} onChange={e => update('address', e.target.value)} id="signup-address" />
          </div>
        </div>
        <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading} id="signup-submit">
          {loading ? <div className="loading-spinner" style={{width:20,height:20,borderWidth:2}} /> : 'Create Account'}
        </button>
        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign In</Link>
        </div>
      </form>
    </div>
  )
}
