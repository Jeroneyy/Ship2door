import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { ArrowRight, Calendar, MapPin, User, Phone, FileText, MessageCircle } from 'lucide-react'
import { format } from 'date-fns'

export default function BookingDetailPage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadBooking()
    const sub = supabase.channel(`booking-${id}`).on('postgres_changes',{event:'*',schema:'public',table:'bookings',filter:`id=eq.${id}`},()=>loadBooking()).subscribe()
    return () => supabase.removeChannel(sub)
  }, [id])

  const loadBooking = async () => {
    const { data } = await supabase.from('bookings').select('*,trips(origin,destination,departure_date,status)').eq('id',id).single()
    setBooking(data)
    setLoading(false)
  }

  const statusSteps = ['pending','confirmed','picked_up','in_transit','out_for_delivery','delivered']
  const statusLabels = ['Pending','Confirmed','Picked Up','In Transit','Delivering','Delivered']

  if (loading) return (<><TopBar title="Booking" showBack/><div className="page-content"><div className="skeleton skeleton-card"/></div></>)
  if (!booking) return (<><TopBar title="Booking" showBack/><div className="page-content"><p>Booking not found</p></div></>)

  const currentStep = statusSteps.indexOf(booking.status === 'pickup_scheduled' ? 'confirmed' : booking.status)

  return (
    <>
      <TopBar title="Booking Details" showBack />
      <div className="page-content fade-in">
        <div className="card card-elevated" style={{marginBottom:16}}>
          <div className="flex justify-between items-center" style={{marginBottom:12}}>
            <h3>{booking.item_description || 'Package'}</h3>
            <span className={`badge ${booking.status==='delivered'?'badge-success':booking.status==='cancelled'?'badge-danger':'badge-primary'}`}>{booking.status.replace(/_/g,' ')}</span>
          </div>
          <div className="trip-progress">
            {statusLabels.map((label,i)=>(
              <div className="progress-step" key={i}>{i<statusLabels.length-1&&<div className={`progress-line ${i<currentStep?'completed':''}`}/>}
                <div className={`progress-dot ${i<currentStep?'completed':i===currentStep?'active':''}`}/>
                <span className={`progress-label ${i===currentStep?'active':''}`}>{label}</span></div>
            ))}
          </div>
        </div>

        <div className="card" style={{marginBottom:12}}>
          <span className="section-title" style={{margin:'0 0 10px'}}>Item Details</span>
          <div style={{display:'grid',gap:8}}>
            <div className="flex justify-between"><span className="text-sm color-secondary">Category</span><span className="text-sm fw-500">{booking.item_category}</span></div>
            <div className="flex justify-between"><span className="text-sm color-secondary">Size</span><span className="text-sm fw-500">{booking.item_size}</span></div>
            <div className="flex justify-between"><span className="text-sm color-secondary">Quantity</span><span className="text-sm fw-500">×{booking.item_count}</span></div>
            {booking.weight_kg>0&&<div className="flex justify-between"><span className="text-sm color-secondary">Weight</span><span className="text-sm fw-500">{booking.weight_kg} kg</span></div>}
            {booking.estimated_price>0&&<div className="flex justify-between"><span className="text-sm color-secondary">Est. Price</span><span className="text-sm fw-700" style={{color:'var(--primary)'}}>₱{booking.estimated_price}</span></div>}
          </div>
        </div>

        <div className="card" style={{marginBottom:12}}>
          <span className="section-title" style={{margin:'0 0 10px'}}>Route</span>
          <div style={{display:'grid',gap:8}}>
            <div><p className="text-xs color-tertiary">📍 Pickup</p><p className="text-sm fw-500">{booking.pickup_address}, {booking.pickup_city}</p></div>
            <div><p className="text-xs color-tertiary">📍 Delivery</p><p className="text-sm fw-500">{booking.delivery_address}, {booking.delivery_city}</p></div>
          </div>
        </div>

        <div className="card" style={{marginBottom:12}}>
          <span className="section-title" style={{margin:'0 0 10px'}}>Recipient</span>
          <p className="text-sm fw-500"><User size={14} style={{marginRight:4}}/> {booking.recipient_name}</p>
          {booking.recipient_phone && <p className="text-sm color-secondary" style={{marginTop:4}}><Phone size={14} style={{marginRight:4}}/> {booking.recipient_phone}</p>}
        </div>

        {booking.special_instructions && (
          <div className="card" style={{marginBottom:12,borderLeft:'3px solid var(--warning)'}}>
            <span className="section-title" style={{margin:'0 0 8px'}}>Special Instructions</span>
            <p className="text-sm">{booking.special_instructions}</p>
          </div>
        )}

        <button className="btn btn-outline btn-full" onClick={()=>navigate('/messages')} style={{marginTop:8}}>
          <MessageCircle size={16}/> Message Business Owner
        </button>
      </div>
    </>
  )
}
