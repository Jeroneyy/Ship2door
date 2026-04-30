import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { User, Phone, MapPin, FileText } from 'lucide-react'
import { format } from 'date-fns'

export default function AdminBookingDetailPage() {
  const { id } = useParams()
  const toast = useToast()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadBooking() }, [id])
  const loadBooking = async () => {
    const { data } = await supabase.from('bookings').select('*,profiles!customer_id(full_name,phone,address,city),trips(origin,destination,departure_date,status)').eq('id',id).single()
    setBooking(data); setLoading(false)
  }

  const updateStatus = async (status) => {
    const updates = {status}
    if(status==='picked_up') updates.picked_up_at=new Date().toISOString()
    if(status==='delivered') updates.delivered_at=new Date().toISOString()
    await supabase.from('bookings').update(updates).eq('id',id)
    toast.success(`Status → ${status.replace(/_/g,' ')}`); loadBooking()
  }

  if(loading) return (<><TopBar title="Booking" showBack/><div className="page-content"><div className="skeleton skeleton-card"/></div></>)
  if(!booking) return (<><TopBar title="Booking" showBack/><div className="page-content"><p>Not found</p></div></>)

  const actions = []
  if(booking.status==='pending') actions.push({label:'Confirm',status:'confirmed',cls:'btn-primary'})
  if(['confirmed','pickup_scheduled'].includes(booking.status)) actions.push({label:'Mark Picked Up',status:'picked_up',cls:'btn-accent'})
  if(booking.status==='picked_up') actions.push({label:'In Transit',status:'in_transit',cls:'btn-primary'})
  if(booking.status==='in_transit') actions.push({label:'Out for Delivery',status:'out_for_delivery',cls:'btn-accent'})
  if(['in_transit','out_for_delivery'].includes(booking.status)) actions.push({label:'✓ Delivered',status:'delivered',cls:'btn-success'})

  return (
    <>
      <TopBar title="Booking Details" showBack />
      <div className="page-content fade-in">
        <div className="card card-elevated" style={{marginBottom:16}}>
          <div className="flex justify-between items-center" style={{marginBottom:8}}>
            <h3>{booking.item_description||'Package'}</h3>
            <span className={`badge ${booking.status==='delivered'?'badge-success':'badge-primary'}`}>{booking.status.replace(/_/g,' ')}</span>
          </div>
          <div style={{display:'grid',gap:6}}>
            <div className="flex justify-between"><span className="text-sm color-secondary">Category</span><span className="text-sm">{booking.item_category}</span></div>
            <div className="flex justify-between"><span className="text-sm color-secondary">Size / Qty</span><span className="text-sm">{booking.item_size} × {booking.item_count}</span></div>
            {booking.weight_kg>0&&<div className="flex justify-between"><span className="text-sm color-secondary">Weight</span><span className="text-sm">{booking.weight_kg}kg</span></div>}
            {booking.estimated_price>0&&<div className="flex justify-between"><span className="text-sm color-secondary">Price</span><span className="text-sm fw-700" style={{color:'var(--primary)'}}>₱{booking.estimated_price}</span></div>}
          </div>
        </div>

        <div className="card" style={{marginBottom:12}}>
          <span className="section-title" style={{margin:'0 0 8px'}}>Customer</span>
          <p className="text-sm fw-600"><User size={14}/> {booking.profiles?.full_name}</p>
          <p className="text-sm color-secondary"><Phone size={14}/> {booking.profiles?.phone||'N/A'}</p>
          <p className="text-sm color-secondary"><MapPin size={14}/> {booking.profiles?.address}, {booking.profiles?.city}</p>
        </div>

        <div className="card" style={{marginBottom:12}}>
          <span className="section-title" style={{margin:'0 0 8px'}}>Route</span>
          <p className="text-sm">📍 <strong>Pickup:</strong> {booking.pickup_address}, {booking.pickup_city}</p>
          <p className="text-sm" style={{marginTop:4}}>📍 <strong>Delivery:</strong> {booking.delivery_address}, {booking.delivery_city}</p>
          <div className="divider"/>
          <p className="text-sm"><strong>Recipient:</strong> {booking.recipient_name}</p>
          {booking.recipient_phone&&<p className="text-sm color-secondary">{booking.recipient_phone}</p>}
        </div>

        {booking.special_instructions && (
          <div className="card" style={{marginBottom:12,borderLeft:'3px solid var(--warning)'}}>
            <span className="section-title" style={{margin:'0 0 8px'}}>⚠️ Special Instructions</span>
            <p className="text-sm">{booking.special_instructions}</p>
          </div>
        )}

        {actions.length > 0 && (
          <div style={{display:'grid',gap:8,marginTop:16}}>
            {actions.map(a => <button key={a.status} className={`btn ${a.cls} btn-full`} onClick={()=>updateStatus(a.status)}>{a.label}</button>)}
          </div>
        )}

        {booking.picked_up_at&&<p className="text-xs color-tertiary" style={{marginTop:12}}>Picked up: {format(new Date(booking.picked_up_at),'MMM d, h:mm a')}</p>}
        {booking.delivered_at&&<p className="text-xs color-tertiary">Delivered: {format(new Date(booking.delivered_at),'MMM d, h:mm a')}</p>}
      </div>
    </>
  )
}
