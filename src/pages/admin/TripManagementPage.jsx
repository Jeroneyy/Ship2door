import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { Plus, ArrowRight, Calendar, Package, X } from 'lucide-react'
import { format } from 'date-fns'

export default function TripManagementPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({origin:'Bohol',destination:'Manila',departure_date:'',estimated_arrival:'',pickup_deadline:'',notes:''})
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadTrips() }, [])
  const loadTrips = async () => {
    const { data } = await supabase.from('trips').select('*,bookings(count)').order('departure_date',{ascending:false})
    setTrips(data || []); setLoading(false)
  }
  const update = (k,v) => setForm(f=>({...f,[k]:v}))

  const handleCreate = async () => {
    if(!form.departure_date) return toast.warning('Please set departure date')
    setSaving(true)
    try {
      const { error } = await supabase.from('trips').insert({admin_id:profile.id,...form,status:'announced'})
      if(error) throw error
      toast.success('Trip created!'); setShowCreate(false); loadTrips()
      setForm({origin:'Bohol',destination:'Manila',departure_date:'',estimated_arrival:'',pickup_deadline:'',notes:''})
    } catch(e) { toast.error(e.message) }
    setSaving(false)
  }

  const statusColors = {announced:'badge-primary',pickup_phase:'badge-warning',in_transit:'badge-accent badge-pulse',delayed:'badge-danger badge-pulse',arrived:'badge-success',delivering:'badge-accent',completed:'badge-neutral',cancelled:'badge-danger'}

  return (
    <>
      <TopBar title="Trip Management" rightAction={<button className="topbar-action" onClick={()=>setShowCreate(true)}><Plus size={22}/></button>}/>
      <div className="page-content fade-in">
        {loading ? [1,2,3].map(i=><div key={i} className="skeleton skeleton-card" style={{marginBottom:12}}/>) :
          trips.length === 0 ? (
            <div className="empty-state" style={{marginTop:60}}><div className="empty-state-icon"><Package size={32}/></div><p className="empty-state-title">No trips yet</p><p className="empty-state-text">Create your first trip to get started!</p>
              <button className="btn btn-primary" onClick={()=>setShowCreate(true)}><Plus size={16}/> Create Trip</button></div>
          ) : trips.map(trip => (
            <div key={trip.id} className="card" style={{marginBottom:12,cursor:'pointer'}} onClick={()=>navigate(`/admin/trips/${trip.id}`)}>
              <div className="flex justify-between items-center" style={{marginBottom:6}}>
                <div className="trip-route"><span className="route-city">{trip.origin}</span><span className="route-arrow"><ArrowRight size={16}/></span><span className="route-city">{trip.destination}</span></div>
                <span className={`badge ${statusColors[trip.status]||'badge-neutral'}`}>{trip.status.replace(/_/g,' ')}</span>
              </div>
              <div className="trip-meta">
                <span className="trip-meta-item"><Calendar size={12}/> {format(new Date(trip.departure_date),'MMM d, yyyy')}</span>
                <span className="trip-meta-item"><Package size={12}/> {trip.bookings?.[0]?.count||0} bookings</span>
              </div>
            </div>
          ))
        }
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={()=>setShowCreate(false)}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-handle"/>
            <div className="flex justify-between items-center" style={{marginBottom:16}}>
              <h3>Create New Trip</h3>
              <button className="btn btn-icon btn-ghost" onClick={()=>setShowCreate(false)}><X size={20}/></button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div className="input-group"><label className="input-label">Origin</label><select className="input" value={form.origin} onChange={e=>{update('origin',e.target.value);update('destination',e.target.value==='Bohol'?'Manila':'Bohol')}}><option>Bohol</option><option>Manila</option></select></div>
              <div className="input-group"><label className="input-label">Destination</label><select className="input" value={form.destination} onChange={e=>update('destination',e.target.value)}><option>Manila</option><option>Bohol</option></select></div>
            </div>
            <div className="input-group"><label className="input-label">Departure Date *</label><input className="input" type="date" value={form.departure_date} onChange={e=>update('departure_date',e.target.value)}/></div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div className="input-group"><label className="input-label">Est. Arrival</label><input className="input" type="date" value={form.estimated_arrival} onChange={e=>update('estimated_arrival',e.target.value)}/></div>
              <div className="input-group"><label className="input-label">Pickup Deadline</label><input className="input" type="date" value={form.pickup_deadline} onChange={e=>update('pickup_deadline',e.target.value)}/></div>
            </div>
            <div className="input-group"><label className="input-label">Notes</label><textarea className="input" rows={2} placeholder="Any trip notes..." value={form.notes} onChange={e=>update('notes',e.target.value)}/></div>
            <button className="btn btn-primary btn-full btn-lg" onClick={handleCreate} disabled={saving}>{saving?'Creating...':'Create Trip'}</button>
          </div>
        </div>
      )}
    </>
  )
}
