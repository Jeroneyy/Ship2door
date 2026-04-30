import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { Ship, Package, ArrowRight, Bell, MapPin, Calendar, ChevronRight, Anchor } from 'lucide-react'
import { format } from 'date-fns'

export default function CustomerDashboard() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [activeTrip, setActiveTrip] = useState(null)
  const [myBookings, setMyBookings] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
    const sub = supabase.channel('dashboard').on('postgres_changes',{event:'*',schema:'public',table:'trips'},()=>loadData()).on('postgres_changes',{event:'*',schema:'public',table:'announcements'},()=>loadData()).subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  const loadData = async () => {
    try {
      const [tripsRes, bookingsRes, announcementsRes] = await Promise.all([
        supabase.from('trips').select('*').not('status','in','("completed","cancelled")').order('departure_date',{ascending:true}).limit(1),
        supabase.from('bookings').select('*,trips(origin,destination,status)').eq('customer_id', profile?.id).not('status','in','("delivered","cancelled")').order('created_at',{ascending:false}).limit(5),
        supabase.from('announcements').select('*').order('is_pinned',{ascending:false}).order('created_at',{ascending:false}).limit(5)
      ])
      setActiveTrip(tripsRes.data?.[0] || null)
      setMyBookings(bookingsRes.data || [])
      setAnnouncements(announcementsRes.data || [])
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  const statusSteps = ['announced','pickup_phase','in_transit','arrived','delivering','completed']
  const statusLabels = ['Announced','Pickup','In Transit','Arrived','Delivering','Done']
  const currentStep = activeTrip ? statusSteps.indexOf(activeTrip.status === 'delayed' ? 'in_transit' : activeTrip.status) : 0

  const getStatusColor = (s) => {
    const m = {pending:'badge-neutral',confirmed:'badge-primary',pickup_scheduled:'badge-warning',picked_up:'badge-accent',in_transit:'badge-primary badge-pulse',out_for_delivery:'badge-accent badge-pulse',delivered:'badge-success',cancelled:'badge-danger'}
    return m[s] || 'badge-neutral'
  }

  const greetingTime = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good Morning'
    if (h < 18) return 'Good Afternoon'
    return 'Good Evening'
  }

  if (loading) return (
    <div className="page-content">
      <div className="skeleton skeleton-title" style={{width:'50%',marginTop:8}}/>
      <div className="skeleton skeleton-text" style={{width:'70%'}}/>
      <div className="skeleton skeleton-card" style={{marginTop:20}}/>
      <div className="skeleton skeleton-card" style={{marginTop:12}}/>
      <div className="skeleton skeleton-card" style={{marginTop:12}}/>
    </div>
  )

  return (
    <div className="page-content fade-in">
      <div className="page-header">
        <p className="text-sm color-secondary" style={{marginBottom:2}}>{greetingTime()}</p>
        <h1 className="page-title">{profile?.full_name?.split(' ')[0] || 'there'} 👋</h1>
      </div>

      {/* Active Trip Banner */}
      {activeTrip && (
        <div className="card card-elevated" onClick={() => navigate(`/trips/${activeTrip.id}`)} style={{background:'linear-gradient(135deg,hsl(222,65%,54%),hsl(222,72%,42%))',color:'#fff',marginBottom:16,cursor:'pointer'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
            <div>
              <p style={{fontSize:'0.6875rem',opacity:0.8,textTransform:'uppercase',letterSpacing:'0.08em',fontWeight:600}}>Active Trip</p>
              <div style={{display:'flex',alignItems:'center',gap:8,marginTop:4}}>
                <span style={{fontSize:'1.125rem',fontWeight:700}}>{activeTrip.origin}</span>
                <ArrowRight size={16} style={{opacity:0.7}}/>
                <span style={{fontSize:'1.125rem',fontWeight:700}}>{activeTrip.destination}</span>
              </div>
            </div>
            {activeTrip.status === 'delayed' && <span className="badge badge-danger badge-pulse" style={{background:'hsla(0,72%,58%,0.25)',color:'#fff'}}>Delayed</span>}
            <ChevronRight size={20} style={{opacity:0.6}}/>
          </div>
          {activeTrip.delay_reason && <p style={{fontSize:'0.75rem',opacity:0.8,marginBottom:8}}>⚠️ {activeTrip.delay_reason}</p>}
          <div className="trip-progress" style={{padding:'8px 0 0'}}>
            {statusLabels.map((label, i) => (
              <div className="progress-step" key={i} style={{position:'relative'}}>
                {i < statusLabels.length - 1 && <div className={`progress-line ${i < currentStep ? 'completed' : ''}`} style={{background: i < currentStep ? 'hsla(152,60%,70%,0.8)' : 'hsla(0,0%,100%,0.2)'}} />}
                <div className={`progress-dot ${i < currentStep ? 'completed' : i === currentStep ? 'active' : ''}`} style={i === currentStep ? {background:'#fff',borderColor:'#fff',boxShadow:'0 0 0 4px hsla(0,0%,100%,0.3)'} : i < currentStep ? {background:'hsla(152,60%,70%,0.9)',borderColor:'hsla(152,60%,70%,0.9)'} : {background:'hsla(0,0%,100%,0.2)',borderColor:'hsla(0,0%,100%,0.2)'}} />
                <span className={`progress-label ${i === currentStep ? 'active' : ''}`} style={{color: i <= currentStep ? '#fff' : 'hsla(0,0%,100%,0.4)'}}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:20}}>
        <button className="card" onClick={() => navigate('/trips')} style={{textAlign:'center',cursor:'pointer',border:'none'}}>
          <Ship size={24} style={{color:'var(--primary)',marginBottom:6}}/>
          <p style={{fontSize:'0.8125rem',fontWeight:600,color:'var(--text-primary)'}}>Trip Schedule</p>
          <p style={{fontSize:'0.6875rem',color:'var(--text-tertiary)'}}>View upcoming trips</p>
        </button>
        <button className="card" onClick={() => navigate('/bookings')} style={{textAlign:'center',cursor:'pointer',border:'none'}}>
          <Package size={24} style={{color:'var(--accent)',marginBottom:6}}/>
          <p style={{fontSize:'0.8125rem',fontWeight:600,color:'var(--text-primary)'}}>My Deliveries</p>
          <p style={{fontSize:'0.6875rem',color:'var(--text-tertiary)'}}>{myBookings.length} active</p>
        </button>
      </div>

      {/* My Active Bookings */}
      {myBookings.length > 0 && (
        <>
          <div className="flex justify-between items-center" style={{marginBottom:10}}>
            <span className="section-title" style={{margin:0}}>Active Deliveries</span>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/bookings')} style={{fontSize:'0.75rem'}}>See All</button>
          </div>
          {myBookings.slice(0,3).map(b => (
            <div key={b.id} className="card" onClick={() => navigate(`/bookings/${b.id}`)} style={{marginBottom:10,cursor:'pointer'}}>
              <div className="flex justify-between items-center">
                <div style={{flex:1,minWidth:0}}>
                  <p style={{fontWeight:600,fontSize:'0.9375rem'}} className="truncate">{b.item_description || 'Package'}</p>
                  <p className="text-xs color-tertiary" style={{marginTop:2}}>{b.trips?.origin} → {b.trips?.destination}</p>
                </div>
                <span className={`badge ${getStatusColor(b.status)}`}>{b.status.replace(/_/g,' ')}</span>
              </div>
            </div>
          ))}
        </>
      )}

      {/* Announcements */}
      {announcements.length > 0 && (
        <>
          <span className="section-title">Announcements</span>
          {announcements.slice(0,4).map(a => (
            <div key={a.id} className="card" style={{marginBottom:10}}>
              <div className="flex items-center gap-2" style={{marginBottom:6}}>
                {a.is_pinned && <span style={{fontSize:'0.75rem'}}>📌</span>}
                <span className={`badge ${a.type === 'delay' ? 'badge-danger' : a.type === 'arrival' ? 'badge-success' : a.type === 'trip' ? 'badge-primary' : 'badge-neutral'}`}>{a.type}</span>
                <span className="text-xs color-tertiary">{format(new Date(a.created_at), 'MMM d, h:mm a')}</span>
              </div>
              <p style={{fontWeight:600,fontSize:'0.9375rem',marginBottom:4}}>{a.title}</p>
              <p className="text-sm color-secondary">{a.message}</p>
            </div>
          ))}
        </>
      )}

      {!activeTrip && myBookings.length === 0 && announcements.length === 0 && (
        <div className="empty-state" style={{marginTop:40}}>
          <div className="empty-state-icon"><Anchor size={32}/></div>
          <p className="empty-state-title">No Active Trips</p>
          <p className="empty-state-text">When the business owner announces a new trip, it will appear here. Stay tuned!</p>
        </div>
      )}
    </div>
  )
}
