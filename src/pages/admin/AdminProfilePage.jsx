import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { User, Phone, MapPin, Mail, LogOut, Settings, DollarSign } from 'lucide-react'

export default function AdminProfilePage() {
  const { profile, updateProfile, signOut, user } = useAuth()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({full_name:profile?.full_name||'',phone:profile?.phone||'',address:profile?.address||'',city:profile?.city||''})
  const [saving, setSaving] = useState(false)
  const [showPricing, setShowPricing] = useState(false)
  const [pricing, setPricing] = useState({per_kilo:100,minimum_charge:150,currency:'PHP'})
  const [pricingSaving, setPricingSaving] = useState(false)

  useEffect(() => {
    supabase.from('settings').select('value').eq('key','pricing').single().then(({data})=>{if(data)setPricing(data.value)})
  },[])

  const update = (k,v) => setForm(f=>({...f,[k]:v}))

  const handleSave = async () => {
    setSaving(true)
    try { await updateProfile(form); toast.success('Profile updated'); setEditing(false) }
    catch(e) { toast.error(e.message) }
    setSaving(false)
  }

  const savePricing = async () => {
    setPricingSaving(true)
    try {
      await supabase.from('settings').upsert({key:'pricing',value:pricing},{onConflict:'key'})
      toast.success('Pricing updated')
      setShowPricing(false)
    } catch(e) { toast.error(e.message) }
    setPricingSaving(false)
  }

  return (
    <>
      <TopBar title="Admin Profile" rightAction={!editing?<button className="topbar-action" onClick={()=>setEditing(true)} style={{fontSize:'0.875rem',fontWeight:600,color:'var(--primary)',width:'auto',padding:'0 8px'}}>Edit</button>:null}/>
      <div className="page-content fade-in">
        <div style={{textAlign:'center',marginBottom:24}}>
          <div className="avatar avatar-lg" style={{margin:'0 auto 12px',fontSize:'1.5rem',width:72,height:72,background:'var(--accent)'}}>{profile?.full_name?.[0]||'A'}</div>
          <h2>{profile?.full_name||'Admin'}</h2>
          <p className="text-sm color-secondary">{user?.email}</p>
          <span className="badge badge-accent" style={{marginTop:8}}>Admin</span>
        </div>

        {editing ? (
          <div className="card" style={{marginBottom:16}}>
            <div className="input-group"><label className="input-label">Full Name</label><input className="input" value={form.full_name} onChange={e=>update('full_name',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">Phone</label><input className="input" type="tel" value={form.phone} onChange={e=>update('phone',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">Address</label><input className="input" value={form.address} onChange={e=>update('address',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">City</label><select className="input" value={form.city} onChange={e=>update('city',e.target.value)}><option>Bohol</option><option>Manila</option></select></div>
            <div className="flex gap-3">
              <button className="btn btn-secondary" style={{flex:1}} onClick={()=>setEditing(false)}>Cancel</button>
              <button className="btn btn-primary" style={{flex:1}} onClick={handleSave} disabled={saving}>{saving?'Saving...':'Save'}</button>
            </div>
          </div>
        ) : (
          <div className="card" style={{marginBottom:16}}>
            <div className="list-item" style={{padding:'12px 0'}}><div className="list-icon" style={{background:'hsla(222,65%,54%,0.1)',color:'var(--primary)'}}><Phone size={18}/></div><div className="list-content"><p className="text-xs color-tertiary">Phone</p><p className="text-sm fw-500">{profile?.phone||'Not set'}</p></div></div>
            <div className="list-item" style={{padding:'12px 0',borderBottom:'none'}}><div className="list-icon" style={{background:'hsla(168,72%,45%,0.1)',color:'var(--accent)'}}><MapPin size={18}/></div><div className="list-content"><p className="text-xs color-tertiary">Location</p><p className="text-sm fw-500">{profile?.address||'Not set'}, {profile?.city}</p></div></div>
          </div>
        )}

        <span className="section-title">Settings</span>
        <div className="card" style={{marginBottom:16}}>
          <div className="list-item" style={{padding:'12px 0',borderBottom:'none',cursor:'pointer'}} onClick={()=>setShowPricing(true)}>
            <div className="list-icon" style={{background:'hsla(38,92%,55%,0.1)',color:'var(--warning)'}}><DollarSign size={18}/></div>
            <div className="list-content"><p className="text-sm fw-500">Pricing Settings</p><p className="text-xs color-tertiary">₱{pricing.per_kilo}/kg · Min ₱{pricing.minimum_charge}</p></div>
          </div>
        </div>

        <button className="btn btn-danger btn-full" onClick={signOut} style={{marginTop:16}}><LogOut size={16}/> Sign Out</button>
        <p className="text-xs color-tertiary text-center" style={{marginTop:24}}>Ship2Door Admin v1.0.0</p>
      </div>

      {showPricing && (
        <div className="modal-overlay" onClick={()=>setShowPricing(false)}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-handle"/><h3 style={{marginBottom:16}}>💰 Pricing Settings</h3>
            <div className="input-group"><label className="input-label">Price per Kilo (₱)</label>
              <input className="input" type="number" value={pricing.per_kilo} onChange={e=>setPricing(p=>({...p,per_kilo:parseFloat(e.target.value)||0}))}/></div>
            <div className="input-group"><label className="input-label">Minimum Charge (₱)</label>
              <input className="input" type="number" value={pricing.minimum_charge} onChange={e=>setPricing(p=>({...p,minimum_charge:parseFloat(e.target.value)||0}))}/></div>
            <button className="btn btn-primary btn-full" onClick={savePricing} disabled={pricingSaving}>{pricingSaving?'Saving...':'Save Pricing'}</button>
          </div>
        </div>
      )}
    </>
  )
}
