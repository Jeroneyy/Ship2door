import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { ArrowRight, Calendar, Clock, AlertTriangle, Send, Package, CheckCircle, Truck, X, Radio } from 'lucide-react'
import { format } from 'date-fns'

const STATUSES = ['announced','pickup_phase','in_transit','delayed','arrived','delivering','completed']
const STATUS_LABELS = {announced:'Announced',pickup_phase:'Pickup Phase',in_transit:'In Transit',delayed:'Delayed',arrived:'Arrived',delivering:'Delivering',completed:'Completed'}
const DELAY_PRESETS = ['High wave intensity','Bad weather conditions','Port congestion','Mechanical issue','Schedule change','Other']

export default function AdminTripDetailPage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [trip, setTrip] = useState(null)
  const [bookings, setBookings] = useState([])
  const [updates, setUpdates] = useState([])
  const [loading, setLoading] = useState(true)
  const [showBroadcast, setShowBroadcast] = useState(false)
  const [showDelay, setShowDelay] = useState(false)
  const [broadcastMsg, setBroadcastMsg] = useState('')
  const [delayReason, setDelayReason] = useState('')
  const [broadcastType, setBroadcastType] = useState('status')

  useEffect(() => { loadData() }, [id])

  const loadData = async () => {
    const [tripRes, bookingsRes, updatesRes] = await Promise.all([
      supabase.from('trips').select('*').eq('id',id).single(),
      supabase.from('bookings').select('*,profiles!customer_id(full_name,phone)').eq('trip_id',id).order('created_at',{ascending:false}),
      supabase.from('trip_updates').select('*').eq('trip_id',id).order('created_at',{ascending:false}).limit(10)
    ])
    setTrip(tripRes.data); setBookings(bookingsRes.data||[]); setUpdates(updatesRes.data||[]); setLoading(false)
  }

  const updateTripStatus = async (status) => {
    const { error } = await supabase.from('trips').update({status, delay_reason: status==='delayed'?trip.delay_reason:''}).eq('id',id)
    if(error) return toast.error(error.message)
    await supabase.from('trip_updates').insert({trip_id:id,admin_id:profile.id,message:`Trip status updated to: ${STATUS_LABELS[status]}`,update_type:'status'})
    toast.success(`Status → ${STATUS_LABELS[status]}`)
    loadData()
  }

  const sendBroadcast = async () => {
    if(!broadcastMsg.trim()) return
    await supabase.from('trip_updates').insert({trip_id:id,admin_id:profile.id,message:broadcastMsg,update_type:broadcastType})
    await supabase.from('announcements').insert({admin_id:profile.id,trip_id:id,title:`Trip Update: ${trip.origin}→${trip.destination}`,message:broadcastMsg,type:broadcastType==='delay'?'delay':'trip'})
    toast.success('Broadcast sent to all customers!')
    setBroadcastMsg(''); setShowBroadcast(false); loadData()
  }

  const sendDelayAlert = async () => {
    if(!delayReason) return
    await supabase.from('trips').update({status:'delayed',delay_reason:delayReason}).eq('id',id)
    await supabase.from('trip_updates').insert({trip_id:id,admin_id:profile.id,message:`⚠️ Trip delayed: ${delayReason}`,update_type:'delay'})
    await supabase.from('announcements').insert({admin_id:profile.id,trip_id:id,title:'Trip Delayed',message:`The trip from ${trip.origin} to ${trip.destination} has been delayed. Reason: ${delayReason}`,type:'delay',is_pinned:true})
    toast.success('Delay alert sent!'); setDelayReason(''); setShowDelay(false); loadData()
  }

  const updateBookingStatus = async (bookingId, status) => {
    const updates = {status}
    if(status==='picked_up') updates.picked_up_at = new Date().toISOString()
    if(status==='delivered') updates.delivered_at = new Date().toISOString()
    await supabase.from('bookings').update(updates).eq('id',bookingId)
    toast.success(`Booking → ${status.replace(/_/g,' ')}`); loadData()
  }

  const statusColors = {pending:'badge-neutral',confirmed:'badge-primary',pickup_scheduled:'badge-warning',picked_up:'badge-accent',in_transit:'badge-primary',out_for_delivery:'badge-accent',delivered:'badge-success',cancelled:'badge-danger'}

  if(loading) return (<><TopBar title="Trip" showBack/><div className="page-content"><div className="skeleton skeleton-card"/></div></>)
  if(!trip) return (<><TopBar title="Trip" showBack/><div className="page-content"><p>Not found</p></div></>)

  const stepIdx = STATUSES.indexOf(trip.status)

  return (
    <>
      <TopBar title={`${trip.origin} → ${trip.destination}`} showBack />
      <div className="page-content fade-in">
        {/* Status & Route */}
        <div className="card card-elevated" style={{marginBottom:16}}>
          <div className="flex justify-between items-center" style={{marginBottom:8}}>
            <div className="trip-route"><span className="route-city">{trip.origin}</span><span className="route-arrow"><ArrowRight size={16}/></span><span className="route-city">{trip.destination}</span></div>
            <span className={`badge ${trip.status==='delayed'?'badge-danger badge-pulse':'badge-primary'}`}>{STATUS_LABELS[trip.status]}</span>
          </div>
          <div className="flex gap-4 mb-2"><span className="text-xs color-secondary"><Calendar size={12}/> {format(new Date(trip.departure_date),'MMM d, yyyy')}</span></div>
          {trip.delay_reason && <div style={{background:'hsla(0,72%,58%,0.08)',padding:'8px 10px',borderRadius:'var(--radius-xs)',marginTop:8}}><p className="text-xs" style={{color:'var(--danger)'}}><AlertTriangle size={12}/> {trip.delay_reason}</p></div>}
        </div>

        {/* Status Control */}
        <span className="section-title">Update Status</span>
        <div className="scroll-x" style={{marginBottom:16}}>
          <div style={{display:'flex',gap:8,paddingBottom:4}}>
            {STATUSES.map(s => (
              <button key={s} className={`btn btn-sm ${trip.status===s?'btn-primary':'btn-outline'}`} onClick={()=>updateTripStatus(s)} style={{whiteSpace:'nowrap',fontSize:'0.75rem'}}>
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:20}}>
          <button className="btn btn-accent btn-sm" onClick={()=>setShowBroadcast(true)}><Radio size={14}/> Broadcast</button>
          <button className="btn btn-danger btn-sm" onClick={()=>setShowDelay(true)}><AlertTriangle size={14}/> Delay Alert</button>
        </div>

        {/* Bookings */}
        <div className="flex justify-between items-center" style={{marginBottom:10}}>
          <span className="section-title" style={{margin:0}}>Bookings ({bookings.length})</span>
        </div>
        {bookings.map(b => (
          <div key={b.id} className="card" style={{marginBottom:10}}>
            <div className="flex justify-between items-center" style={{marginBottom:6}}>
              <div style={{flex:1,minWidth:0}}>
                <p className="fw-600 text-sm truncate">{b.item_description||'Package'}</p>
                <p className="text-xs color-tertiary">{b.profiles?.full_name} · {b.profiles?.phone}</p>
              </div>
              <span className={`badge ${statusColors[b.status]||'badge-neutral'}`}>{b.status.replace(/_/g,' ')}</span>
            </div>
            {b.special_instructions && <p className="text-xs" style={{color:'var(--warning)',marginBottom:6}}>📋 {b.special_instructions}</p>}
            <div className="scroll-x"><div style={{display:'flex',gap:6}}>
              {b.status==='pending'&&<button className="btn btn-sm btn-primary" onClick={()=>updateBookingStatus(b.id,'confirmed')} style={{fontSize:'0.6875rem'}}>Confirm</button>}
              {['confirmed','pickup_scheduled'].includes(b.status)&&<button className="btn btn-sm btn-accent" onClick={()=>updateBookingStatus(b.id,'picked_up')} style={{fontSize:'0.6875rem'}}>Picked Up</button>}
              {b.status==='picked_up'&&<button className="btn btn-sm btn-primary" onClick={()=>updateBookingStatus(b.id,'in_transit')} style={{fontSize:'0.6875rem'}}>In Transit</button>}
              {b.status==='in_transit'&&<button className="btn btn-sm btn-accent" onClick={()=>updateBookingStatus(b.id,'out_for_delivery')} style={{fontSize:'0.6875rem'}}>Out for Delivery</button>}
              {['in_transit','out_for_delivery'].includes(b.status)&&<button className="btn btn-sm btn-success" onClick={()=>updateBookingStatus(b.id,'delivered')} style={{fontSize:'0.6875rem'}}>✓ Delivered</button>}
              <button className="btn btn-sm btn-outline" onClick={()=>navigate(`/admin/bookings/${b.id}`)} style={{fontSize:'0.6875rem'}}>Details</button>
            </div></div>
          </div>
        ))}

        {/* Updates Feed */}
        {updates.length > 0 && (
          <>
            <span className="section-title">Update History</span>
            {updates.map(u => (
              <div key={u.id} className="card" style={{marginBottom:8}}>
                <div className="flex items-center gap-2" style={{marginBottom:4}}>
                  <span className={`badge ${u.update_type==='delay'?'badge-danger':'badge-primary'}`}>{u.update_type}</span>
                  <span className="text-xs color-tertiary">{format(new Date(u.created_at),'MMM d, h:mm a')}</span>
                </div>
                <p className="text-sm">{u.message}</p>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Broadcast Modal */}
      {showBroadcast && (
        <div className="modal-overlay" onClick={()=>setShowBroadcast(false)}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-handle"/><h3 style={{marginBottom:16}}>📡 Broadcast Update</h3>
            <p className="text-sm color-secondary" style={{marginBottom:12}}>This message will be sent to ALL customers watching this trip.</p>
            <div className="input-group"><label className="input-label">Type</label>
              <select className="input" value={broadcastType} onChange={e=>setBroadcastType(e.target.value)}><option value="status">Status</option><option value="location">Location</option><option value="eta">ETA</option><option value="arrival">Arrival</option><option value="departure">Departure</option><option value="custom">Custom</option></select></div>
            <div className="input-group"><label className="input-label">Message</label>
              <textarea className="input" rows={3} placeholder="e.g., We are now boarding the ship..." value={broadcastMsg} onChange={e=>setBroadcastMsg(e.target.value)}/></div>
            <button className="btn btn-primary btn-full" onClick={sendBroadcast}><Send size={16}/> Send Broadcast</button>
          </div>
        </div>
      )}

      {/* Delay Modal */}
      {showDelay && (
        <div className="modal-overlay" onClick={()=>setShowDelay(false)}>
          <div className="modal-content" onClick={e=>e.stopPropagation()}>
            <div className="modal-handle"/><h3 style={{marginBottom:16}}>⚠️ Delay Alert</h3>
            <p className="text-sm color-secondary" style={{marginBottom:12}}>Select or type the delay reason. All customers will be notified.</p>
            <div style={{display:'flex',flexWrap:'wrap',gap:8,marginBottom:12}}>
              {DELAY_PRESETS.map(p => <button key={p} className={`btn btn-sm ${delayReason===p?'btn-danger':'btn-outline'}`} onClick={()=>setDelayReason(p)}>{p}</button>)}
            </div>
            <div className="input-group"><label className="input-label">Custom Reason</label>
              <input className="input" placeholder="Type custom reason..." value={delayReason} onChange={e=>setDelayReason(e.target.value)}/></div>
            <button className="btn btn-danger btn-full" onClick={sendDelayAlert}><AlertTriangle size={16}/> Send Delay Alert</button>
          </div>
        </div>
      )}
    </>
  )
}
