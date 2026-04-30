import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { Plus, Pin, Megaphone, X } from 'lucide-react'
import { format } from 'date-fns'

export default function AnnouncementPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({title:'',message:'',type:'general',is_pinned:false})
  const [trips, setTrips] = useState([])
  const [selectedTrip, setSelectedTrip] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const [annRes, tripRes] = await Promise.all([
      supabase.from('announcements').select('*').order('is_pinned',{ascending:false}).order('created_at',{ascending:false}),
      supabase.from('trips').select('id,origin,destination,departure_date').not('status','in','("completed","cancelled")').order('departure_date',{ascending:true})
    ])
    setAnnouncements(annRes.data||[]); setTrips(tripRes.data||[]); setLoading(false)
  }

  const handleCreate = async () => {
    if(!form.title||!form.message) return toast.warning('Please fill in title and message')
    setSaving(true)
    try {
      const { error } = await supabase.from('announcements').insert({admin_id:profile.id,trip_id:selectedTrip||null,...form})
      if(error) throw error
      toast.success('Announcement posted!'); setShowCreate(false); loadData()
      setForm({title:'',message:'',type:'general',is_pinned:false}); setSelectedTrip('')
    } catch(e) { toast.error(e.message) }
    setSaving(false)
  }

  const togglePin = async (id, current) => {
    await supabase.from('announcements').update({is_pinned:!current}).eq('id',id)
    loadData()
  }

  const deleteAnnouncement = async (id) => {
    await supabase.from('announcements').delete().eq('id',id)
    toast.info('Deleted'); loadData()
  }

  const typeColors = {trip:'badge-primary',delay:'badge-danger',arrival:'badge-success',general:'badge-neutral',pickup_schedule:'badge-warning',completed:'badge-accent'}

  return (
    <>
      <TopBar title="Announcements" rightAction={<button className="topbar-action" onClick={()=>setShowCreate(true)}><Plus size={22}/></button>}/>
      <div className="page-content fade-in">
        {loading ? [1,2,3].map(i=><div key={i} className="skeleton skeleton-card" style={{marginBottom:10}}/>) :
          announcements.length===0 ? <div className="empty-state" style={{marginTop:60}}><div className="empty-state-icon"><Megaphone size={32}/></div><p className="empty-state-title">No announcements</p><p className="empty-state-text">Post an announcement to notify customers.</p></div> :
          announcements.map(a => (
            <div key={a.id} className="card" style={{marginBottom:10}}>
              <div className="flex justify-between items-center" style={{marginBottom:6}}>
                <div className="flex items-center gap-2">
                  {a.is_pinned&&<span>📌</span>}
                  <span className={`badge ${typeColors[a.type]||'badge-neutral'}`}>{a.type}</span>
                  <span className="text-xs color-tertiary">{format(new Date(a.created_at),'MMM d, h:mm a')}</span>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-icon btn-ghost btn-sm" onClick={()=>togglePin(a.id,a.is_pinned)} style={{width:28,height:28}}><Pin size={14}/></button>
                  <button className="btn btn-icon btn-ghost btn-sm" onClick={()=>deleteAnnouncement(a.id)} style={{width:28,height:28,color:'var(--danger)'}}><X size={14}/></button>
                </div>
              </div>
              <p className="fw-600" style={{marginBottom:4}}>{a.title}</p>
              <p className="text-sm color-secondary">{a.message}</p>
            </div>
          ))
        }
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={()=>setShowCreate(false)}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-handle"/><h3 style={{marginBottom:16}}>New Announcement</h3>
            <div className="input-group"><label className="input-label">Title</label><input className="input" placeholder="Announcement title" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></div>
            <div className="input-group"><label className="input-label">Message</label><textarea className="input" rows={3} placeholder="Write your announcement..." value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))}/></div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div className="input-group"><label className="input-label">Type</label><select className="input" value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}><option value="general">General</option><option value="trip">Trip</option><option value="delay">Delay</option><option value="arrival">Arrival</option><option value="pickup_schedule">Pickup Schedule</option><option value="completed">Completed</option></select></div>
              <div className="input-group"><label className="input-label">Link to Trip</label><select className="input" value={selectedTrip} onChange={e=>setSelectedTrip(e.target.value)}><option value="">None</option>{trips.map(t=><option key={t.id} value={t.id}>{t.origin}→{t.destination} ({format(new Date(t.departure_date),'MMM d')})</option>)}</select></div>
            </div>
            <label style={{display:'flex',alignItems:'center',gap:8,marginBottom:16,fontSize:'0.875rem',cursor:'pointer'}}>
              <input type="checkbox" checked={form.is_pinned} onChange={e=>setForm(f=>({...f,is_pinned:e.target.checked}))}/> Pin this announcement
            </label>
            <button className="btn btn-primary btn-full" onClick={handleCreate} disabled={saving}>{saving?'Posting...':'Post Announcement'}</button>
          </div>
        </div>
      )}
    </>
  )
}
