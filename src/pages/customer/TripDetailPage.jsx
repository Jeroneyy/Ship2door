import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { ArrowRight, Calendar, Clock, Package, AlertTriangle, MapPin, Send } from 'lucide-react'
import { format } from 'date-fns'

export default function TripDetailPage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [trip, setTrip] = useState(null)
  const [updates, setUpdates] = useState([])
  const [myBookings, setMyBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
    const sub = supabase.channel(`trip-${id}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'trips',filter:`id=eq.${id}`},()=>loadData())
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'trip_updates',filter:`trip_id=eq.${id}`},()=>loadData())
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [id])

  const loadData = async () => {
    const [tripRes, updatesRes, bookingsRes] = await Promise.all([
      supabase.from('trips').select('*').eq('id', id).single(),
      supabase.from('trip_updates').select('*').eq('trip_id', id).order('created_at',{ascending:false}),
      supabase.from('bookings').select('*').eq('trip_id', id).eq('customer_id', profile?.id).order('created_at',{ascending:false})
    ])
    setTrip(tripRes.data)
    setUpdates(updatesRes.data || [])
    setMyBookings(bookingsRes.data || [])
    setLoading(false)
  }

  const statusSteps = ['announced','pickup_phase','in_transit','arrived','delivering','completed']
  const statusLabels = ['Announced','Pickup','In Transit','Arrived','Delivering','Done']

  if (loading) return (<><TopBar title="Trip" showBack/><div className="page-content"><div className="skeleton skeleton-card"/></div></>)
  if (!trip) return (<><TopBar title="Trip" showBack/><div className="page-content"><p>Trip not found</p></div></>)

  const currentStep = statusSteps.indexOf(trip.status === 'delayed' ? 'in_transit' : trip.status)
  const canBook = ['announced','pickup_phase'].includes(trip.status)
  const getStatusColor = s => ({pending:'badge-neutral',confirmed:'badge-primary',picked_up:'badge-accent',in_transit:'badge-primary badge-pulse',delivered:'badge-success'}[s]||'badge-neutral')

  return (
    <>
      <TopBar title={`${trip.origin} → ${trip.destination}`} showBack />
      <div className="page-content fade-in">
        <div className="card card-elevated" style={{marginBottom:16}}>
          <div className="flex justify-between items-center" style={{marginBottom:12}}>
            <div className="trip-route">
              <span className="route-city">{trip.origin}</span>
              <span className="route-arrow"><ArrowRight size={16}/></span>
              <span className="route-city">{trip.destination}</span>
            </div>
            <span className={`badge ${trip.status==='delayed'?'badge-danger badge-pulse':'badge-primary'}`}>{trip.status.replace(/_/g,' ')}</span>
          </div>
          {trip.status === 'delayed' && trip.delay_reason && (
            <div style={{background:'hsla(0,72%,58%,0.08)',padding:'10px 12px',borderRadius:'var(--radius-xs)',marginBottom:12,display:'flex',gap:8,alignItems:'flex-start'}}>
              <AlertTriangle size={16} style={{color:'var(--danger)',flexShrink:0,marginTop:2}}/>
              <p style={{fontSize:'0.8125rem',color:'var(--danger)'}}>{trip.delay_reason}</p>
            </div>
          )}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:12}}>
            <div><p className="text-xs color-tertiary">Departure</p><p className="text-sm fw-600"><Calendar size={12} style={{marginRight:4}}/>{format(new Date(trip.departure_date),'MMM d, yyyy')}</p></div>
            {trip.estimated_arrival && <div><p className="text-xs color-tertiary">Est. Arrival</p><p className="text-sm fw-600"><Clock size={12} style={{marginRight:4}}/>{format(new Date(trip.estimated_arrival),'MMM d, yyyy')}</p></div>}
          </div>
          {trip.pickup_deadline && <p className="text-xs" style={{color:'var(--warning)',fontWeight:600}}>⏰ Pickup deadline: {format(new Date(trip.pickup_deadline),'MMM d, yyyy')}</p>}
          <div className="trip-progress" style={{paddingBottom:0}}>
            {statusLabels.map((label, i) => (
              <div className="progress-step" key={i}>{i < statusLabels.length-1 && <div className={`progress-line ${i<currentStep?'completed':''}`}/>}
                <div className={`progress-dot ${i<currentStep?'completed':i===currentStep?'active':''}`}/>
                <span className={`progress-label ${i===currentStep?'active':''}`}>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {canBook && (
          <button className="btn btn-primary btn-full btn-lg" onClick={() => navigate(`/book/${trip.id}`)} style={{marginBottom:20}}>
            <Send size={18}/> Book a Delivery
          </button>
        )}

        {myBookings.length > 0 && (
          <>
            <span className="section-title">My Bookings on This Trip</span>
            {myBookings.map(b => (
              <div key={b.id} className="card" style={{marginBottom:10,cursor:'pointer'}} onClick={() => navigate(`/bookings/${b.id}`)}>
                <div className="flex justify-between items-center">
                  <div><p className="fw-600">{b.item_description||'Package'}</p><p className="text-xs color-tertiary">{b.item_category} · {b.item_size}</p></div>
                  <span className={`badge ${getStatusColor(b.status)}`}>{b.status.replace(/_/g,' ')}</span>
                </div>
              </div>
            ))}
          </>
        )}

        {updates.length > 0 && (
          <>
            <span className="section-title">Live Updates</span>
            {updates.map(u => (
              <div key={u.id} className="card" style={{marginBottom:8}}>
                <div className="flex items-center gap-2" style={{marginBottom:4}}>
                  <span className={`badge ${u.update_type==='delay'?'badge-danger':u.update_type==='arrival'?'badge-success':'badge-primary'}`}>{u.update_type}</span>
                  <span className="text-xs color-tertiary">{format(new Date(u.created_at),'MMM d, h:mm a')}</span>
                </div>
                <p className="text-sm">{u.message}</p>
              </div>
            ))}
          </>
        )}
        {trip.notes && (<><span className="section-title">Notes</span><div className="card"><p className="text-sm color-secondary">{trip.notes}</p></div></>)}
      </div>
    </>
  )
}
