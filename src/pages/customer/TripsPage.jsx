import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { ArrowRight, Calendar, Package, Anchor } from 'lucide-react'
import { format } from 'date-fns'

export default function TripsPage() {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('upcoming')
  const navigate = useNavigate()

  useEffect(() => { loadTrips() }, [])

  const loadTrips = async () => {
    const { data } = await supabase.from('trips').select('*, bookings(count)').order('departure_date', { ascending: false })
    setTrips(data || [])
    setLoading(false)
  }

  const upcoming = trips.filter(t => !['completed','cancelled'].includes(t.status))
  const past = trips.filter(t => ['completed','cancelled'].includes(t.status))
  const displayed = tab === 'upcoming' ? upcoming : past

  const statusColors = {announced:'badge-primary',pickup_phase:'badge-warning',in_transit:'badge-accent badge-pulse',delayed:'badge-danger badge-pulse',arrived:'badge-success',delivering:'badge-accent',completed:'badge-neutral',cancelled:'badge-danger'}

  if (loading) return (<><TopBar title="Trips" /><div className="page-content">{[1,2,3].map(i=><div key={i} className="skeleton skeleton-card" style={{marginBottom:12}}/>)}</div></>)

  return (
    <>
      <TopBar title="Trip Schedule" />
      <div className="page-content fade-in">
        <div className="tabs">
          <button className={`tab ${tab==='upcoming'?'active':''}`} onClick={()=>setTab('upcoming')}>Upcoming ({upcoming.length})</button>
          <button className={`tab ${tab==='past'?'active':''}`} onClick={()=>setTab('past')}>Past ({past.length})</button>
        </div>

        {displayed.length === 0 ? (
          <div className="empty-state" style={{marginTop:40}}>
            <div className="empty-state-icon"><Anchor size={32}/></div>
            <p className="empty-state-title">No {tab} trips</p>
            <p className="empty-state-text">{tab==='upcoming'?'New trips will be announced by the business owner.':'No completed trips yet.'}</p>
          </div>
        ) : displayed.map(trip => (
          <div key={trip.id} className="card" style={{marginBottom:12,cursor:'pointer'}} onClick={() => navigate(`/trips/${trip.id}`)}>
            <div className="flex justify-between items-center" style={{marginBottom:8}}>
              <div className="trip-route">
                <span className="route-city">{trip.origin}</span>
                <span className="route-arrow"><ArrowRight size={16}/></span>
                <span className="route-city">{trip.destination}</span>
              </div>
              <span className={`badge ${statusColors[trip.status]||'badge-neutral'}`}>{trip.status.replace(/_/g,' ')}</span>
            </div>
            <div className="trip-meta">
              <span className="trip-meta-item"><Calendar size={12}/> {format(new Date(trip.departure_date),'MMM d, yyyy')}</span>
              <span className="trip-meta-item"><Package size={12}/> {trip.bookings?.[0]?.count||0} bookings</span>
            </div>
            {trip.pickup_deadline && tab==='upcoming' && (
              <p style={{fontSize:'0.6875rem',color:'var(--warning)',fontWeight:600,marginTop:8}}>⏰ Pickup deadline: {format(new Date(trip.pickup_deadline),'MMM d')}</p>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
