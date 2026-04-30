import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useToast } from '../../context/ToastContext'
import TopBar from '../../components/navigation/TopBar'
import { Package, ArrowRight, Filter } from 'lucide-react'
import { format } from 'date-fns'

export default function BookingManagementPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => { loadBookings() }, [])
  const loadBookings = async () => {
    const { data } = await supabase.from('bookings').select('*,profiles!customer_id(full_name,phone),trips(origin,destination,departure_date)').order('created_at',{ascending:false})
    setBookings(data||[]); setLoading(false)
  }

  const filtered = filter==='all'?bookings:bookings.filter(b=>b.status===filter)
  const statusColors = {pending:'badge-neutral',confirmed:'badge-primary',pickup_scheduled:'badge-warning',picked_up:'badge-accent',in_transit:'badge-primary badge-pulse',out_for_delivery:'badge-accent badge-pulse',delivered:'badge-success',cancelled:'badge-danger'}
  const filters = ['all','pending','confirmed','picked_up','in_transit','out_for_delivery','delivered']

  return (
    <>
      <TopBar title="All Bookings" />
      <div className="page-content fade-in">
        <div className="scroll-x" style={{marginBottom:16}}>
          <div style={{display:'flex',gap:6}}>
            {filters.map(f => <button key={f} className={`btn btn-sm ${filter===f?'btn-primary':'btn-outline'}`} onClick={()=>setFilter(f)} style={{whiteSpace:'nowrap',fontSize:'0.75rem',textTransform:'capitalize'}}>{f==='all'?`All (${bookings.length})`:f.replace(/_/g,' ')}</button>)}
          </div>
        </div>
        {loading ? [1,2,3].map(i=><div key={i} className="skeleton skeleton-card" style={{marginBottom:10}}/>) :
          filtered.length===0 ? <div className="empty-state" style={{marginTop:40}}><div className="empty-state-icon"><Package size={32}/></div><p className="empty-state-title">No bookings found</p></div> :
          filtered.map(b => (
            <div key={b.id} className="card" style={{marginBottom:10,cursor:'pointer'}} onClick={()=>navigate(`/admin/bookings/${b.id}`)}>
              <div className="flex justify-between items-center" style={{marginBottom:4}}>
                <p className="fw-600 text-sm truncate" style={{flex:1}}>{b.item_description||'Package'}</p>
                <span className={`badge ${statusColors[b.status]}`}>{b.status.replace(/_/g,' ')}</span>
              </div>
              <p className="text-xs color-secondary">{b.profiles?.full_name} · {b.profiles?.phone}</p>
              <div className="flex justify-between items-center" style={{marginTop:4}}>
                <span className="text-xs color-tertiary">{b.trips?.origin}→{b.trips?.destination} · {b.item_category}</span>
                {b.estimated_price>0&&<span className="text-xs fw-600" style={{color:'var(--primary)'}}>₱{b.estimated_price}</span>}
              </div>
              {b.special_instructions&&<p className="text-xs" style={{color:'var(--warning)',marginTop:4}}>📋 {b.special_instructions}</p>}
            </div>
          ))
        }
      </div>
    </>
  )
}
