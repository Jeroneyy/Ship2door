import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import TopBar from '../../components/navigation/TopBar'
import { User, Phone, MapPin, Mail, LogOut, Shield, Info } from 'lucide-react'

export default function CustomerProfilePage() {
  const { profile, updateProfile, signOut, user } = useAuth()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ full_name: profile?.full_name||'', phone: profile?.phone||'', address: profile?.address||'', city: profile?.city||'Bohol' })
  const [saving, setSaving] = useState(false)

  const update = (k,v) => setForm(f=>({...f,[k]:v}))

  const handleSave = async () => {
    setSaving(true)
    try { await updateProfile(form); toast.success('Profile updated'); setEditing(false) }
    catch(e) { toast.error(e.message) }
    setSaving(false)
  }

  const handleLogout = async () => {
    await signOut()
    toast.info('Logged out')
  }

  return (
    <>
      <TopBar title="Profile" rightAction={!editing ? <button className="topbar-action" onClick={()=>setEditing(true)} style={{fontSize:'0.875rem',fontWeight:600,color:'var(--primary)',width:'auto',padding:'0 8px'}}>Edit</button> : null}/>
      <div className="page-content fade-in">
        <div style={{textAlign:'center',marginBottom:24}}>
          <div className="avatar avatar-lg" style={{margin:'0 auto 12px',fontSize:'1.5rem',width:72,height:72}}>{profile?.full_name?.[0]||'U'}</div>
          <h2>{profile?.full_name || 'User'}</h2>
          <p className="text-sm color-secondary">{user?.email}</p>
        </div>

        {editing ? (
          <div className="card" style={{marginBottom:16}}>
            <div className="input-group"><label className="input-label">Full Name</label><input className="input" value={form.full_name} onChange={e=>update('full_name',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">Phone</label><input className="input" type="tel" value={form.phone} onChange={e=>update('phone',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">Address</label><input className="input" value={form.address} onChange={e=>update('address',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">City</label><select className="input" value={form.city} onChange={e=>update('city',e.target.value)}><option>Bohol</option><option>Manila</option><option>Other</option></select></div>
            <div className="flex gap-3">
              <button className="btn btn-secondary" style={{flex:1}} onClick={()=>setEditing(false)}>Cancel</button>
              <button className="btn btn-primary" style={{flex:1}} onClick={handleSave} disabled={saving}>{saving?'Saving...':'Save'}</button>
            </div>
          </div>
        ) : (
          <div className="card" style={{marginBottom:16}}>
            <div className="list-item" style={{padding:'12px 0'}}><div className="list-icon" style={{background:'hsla(222,65%,54%,0.1)',color:'var(--primary)'}}><Phone size={18}/></div><div className="list-content"><p className="text-xs color-tertiary">Phone</p><p className="text-sm fw-500">{profile?.phone||'Not set'}</p></div></div>
            <div className="list-item" style={{padding:'12px 0'}}><div className="list-icon" style={{background:'hsla(168,72%,45%,0.1)',color:'var(--accent)'}}><MapPin size={18}/></div><div className="list-content"><p className="text-xs color-tertiary">Address</p><p className="text-sm fw-500">{profile?.address||'Not set'}, {profile?.city}</p></div></div>
            <div className="list-item" style={{padding:'12px 0',borderBottom:'none'}}><div className="list-icon" style={{background:'hsla(38,92%,55%,0.1)',color:'var(--warning)'}}><Mail size={18}/></div><div className="list-content"><p className="text-xs color-tertiary">Email</p><p className="text-sm fw-500">{user?.email}</p></div></div>
          </div>
        )}

        <div className="card" style={{marginBottom:16}}>
          <div className="list-item" style={{padding:'12px 0',borderBottom:'none'}}>
            <div className="list-icon" style={{background:'hsla(220,12%,48%,0.1)',color:'var(--text-secondary)'}}><Info size={18}/></div>
            <div className="list-content"><p className="text-sm fw-500">About Ship2Door</p><p className="text-xs color-tertiary">Manila ↔ Bohol Delivery Service</p></div>
          </div>
        </div>

        <button className="btn btn-danger btn-full" onClick={handleLogout} style={{marginTop:8}}>
          <LogOut size={16}/> Sign Out
        </button>

        <p className="text-xs color-tertiary text-center" style={{marginTop:24}}>Ship2Door v1.0.0</p>
      </div>
    </>
  )
}
