import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { Package, ArrowRight } from 'lucide-react'
import { format } from 'date-fns'

export default function MyBookingsPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('active')

  useEffect(() => {
    loadBookings()
    const sub = supabase.channel('my-bookings').on('postgres_changes',{event:'*',schema:'public',table:'bookings',filter:`customer_id=eq.${profile?.id}`},()=>loadBookings()).subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  const loadBookings = async () => {
    const { data } = await supabase.from('bookings').select('*,trips(origin,destination,departure_date,status)').eq('customer_id',profile?.id).order('created_at',{ascending:false})
    setBookings(data || [])
    setLoading(false)
  }

  const active = bookings.filter(b => !['delivered','cancelled'].includes(b.status))
  const completed = bookings.filter(b => ['delivered','cancelled'].includes(b.status))
  const displayed = tab === 'active' ? active : completed

  const statusColors = {pending:'badge-neutral',confirmed:'badge-primary',pickup_scheduled:'badge-warning',picked_up:'badge-accent',in_transit:'badge-primary badge-pulse',out_for_delivery:'badge-accent badge-pulse',delivered:'badge-success',cancelled:'badge-danger'}

  if (loading) return (<><TopBar title="My Bookings"/><div className="page-content">{[1,2,3].map(i=><div key={i} className="skeleton skeleton-card" style={{marginBottom:12}}/>)}</div></>)

  return (
    <>
      <TopBar title="My Bookings" />
      <div className="page-content fade-in">
        <div className="tabs">
          <button className={`tab ${tab==='active'?'active':''}`} onClick={()=>setTab('active')}>Active ({active.length})</button>
          <button className={`tab ${tab==='completed'?'active':''}`} onClick={()=>setTab('completed')}>Completed ({completed.length})</button>
        </div>

        {displayed.length === 0 ? (
          <div className="empty-state" style={{marginTop:40}}>
            <div className="empty-state-icon"><Package size={32}/></div>
            <p className="empty-state-title">No {tab} bookings</p>
            <p className="empty-state-text">{tab==='active'?'Book a delivery from the Trips page!':'Your completed deliveries will appear here.'}</p>
          </div>
        ) : displayed.map(b => (
          <div key={b.id} className="card" style={{marginBottom:10,cursor:'pointer'}} onClick={()=>navigate(`/bookings/${b.id}`)}>
            <div className="flex justify-between items-center" style={{marginBottom:6}}>
              <p className="fw-600 truncate" style={{flex:1}}>{b.item_description||'Package'}</p>
              <span className={`badge ${statusColors[b.status]||'badge-neutral'}`}>{b.status.replace(/_/g,' ')}</span>
            </div>
            <div className="flex items-center gap-2" style={{marginBottom:4}}>
              <span className="text-xs color-secondary">{b.trips?.origin}</span>
              <ArrowRight size={10} style={{color:'var(--text-tertiary)'}}/>
              <span className="text-xs color-secondary">{b.trips?.destination}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs color-tertiary">{b.item_category} · {b.item_size} · ×{b.item_count}</span>
              {b.estimated_price > 0 && <span className="text-xs fw-600" style={{color:'var(--primary)'}}>₱{b.estimated_price}</span>}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
