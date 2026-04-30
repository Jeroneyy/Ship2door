import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { Package, Shirt, FileText, UtensilsCrossed, Smartphone, Briefcase, Tv, HelpCircle, ChevronRight, ChevronLeft } from 'lucide-react'

const categories = [
  {value:'package',label:'Package',icon:'📦'},{value:'luggage',label:'Luggage',icon:'🧳'},
  {value:'document',label:'Document',icon:'📄'},{value:'food',label:'Food',icon:'🍱'},
  {value:'electronics',label:'Electronics',icon:'📱'},{value:'clothing',label:'Clothing',icon:'👕'},
  {value:'appliance',label:'Appliance',icon:'📺'},{value:'other',label:'Other',icon:'📎'}
]
const sizes = [
  {value:'small',label:'Small',desc:'< 3kg'},{value:'medium',label:'Medium',desc:'3-10kg'},
  {value:'large',label:'Large',desc:'10-25kg'},{value:'extra_large',label:'XL',desc:'25kg+'}
]

export default function BookDeliveryPage() {
  const { tripId } = useParams()
  const { profile } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [trip, setTrip] = useState(null)
  const [pricing, setPricing] = useState({per_kilo:100,minimum_charge:150})
  const [form, setForm] = useState({
    item_description:'',item_category:'package',item_size:'medium',item_count:1,weight_kg:'',
    pickup_address:'',pickup_city:profile?.city||'Bohol',
    delivery_address:'',delivery_city:'',
    recipient_name:'',recipient_phone:'',special_instructions:''
  })

  useEffect(() => {
    supabase.from('trips').select('*').eq('id',tripId).single().then(({data})=>setTrip(data))
    supabase.from('settings').select('value').eq('key','pricing').single().then(({data})=>{if(data)setPricing(data.value)})
  }, [tripId])

  const update = (k,v) => setForm(f=>({...f,[k]:v}))
  const estPrice = Math.max((parseFloat(form.weight_kg)||0) * pricing.per_kilo, pricing.minimum_charge) * form.item_count

  useEffect(() => {
    if(trip){update('delivery_city', trip.destination); update('pickup_city', trip.origin === 'Bohol' ? 'Bohol' : 'Manila')}
  },[trip])

  const handleSubmit = async () => {
    if(!form.item_description) return toast.warning('Please describe your item')
    if(!form.pickup_address) return toast.warning('Please enter pickup address')
    if(!form.delivery_address) return toast.warning('Please enter delivery address')
    if(!form.recipient_name) return toast.warning('Please enter recipient name')
    setLoading(true)
    try {
      const { error } = await supabase.from('bookings').insert({
        trip_id: tripId, customer_id: profile.id,
        item_description: form.item_description, item_category: form.item_category,
        item_size: form.item_size, item_count: form.item_count,
        weight_kg: parseFloat(form.weight_kg)||0, estimated_price: estPrice,
        pickup_address: form.pickup_address, pickup_city: form.pickup_city,
        delivery_address: form.delivery_address, delivery_city: form.delivery_city,
        recipient_name: form.recipient_name, recipient_phone: form.recipient_phone,
        special_instructions: form.special_instructions
      })
      if(error) throw error
      toast.success('Delivery booked successfully!')
      navigate('/bookings')
    } catch(e) { toast.error(e.message) }
    setLoading(false)
  }

  const totalSteps = 4
  const stepTitles = ['Item Details','Pickup Info','Delivery Info','Review']

  return (
    <>
      <TopBar title="Book Delivery" showBack />
      <div className="page-content fade-in">
        <div className="step-indicator">
          {[0,1,2,3].map(i => <div key={i} className={`step-dot ${i===step?'active':i<step?'completed':''}`}/>)}
        </div>
        <p className="text-center text-sm fw-600" style={{marginBottom:20}}>{stepTitles[step]}</p>

        {step === 0 && (
          <div className="fade-in">
            <div className="input-group"><label className="input-label">What are you sending? *</label>
              <input className="input" placeholder="e.g., 2 boxes of clothes" value={form.item_description} onChange={e=>update('item_description',e.target.value)}/></div>
            <label className="input-label">Category</label>
            <div className="category-grid">
              {categories.map(c => <div key={c.value} className={`category-item ${form.item_category===c.value?'selected':''}`} onClick={()=>update('item_category',c.value)}>
                <span className="category-icon">{c.icon}</span>{c.label}</div>)}
            </div>
            <label className="input-label">Size</label>
            <div className="size-grid">
              {sizes.map(s => <div key={s.value} className={`size-item ${form.item_size===s.value?'selected':''}`} onClick={()=>update('item_size',s.value)}>
                <p className="size-label">{s.label}</p><p className="size-desc">{s.desc}</p></div>)}
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div className="input-group"><label className="input-label">Quantity</label>
                <input className="input" type="number" min="1" value={form.item_count} onChange={e=>update('item_count',parseInt(e.target.value)||1)}/></div>
              <div className="input-group"><label className="input-label">Weight (kg)</label>
                <input className="input" type="number" step="0.5" placeholder="0" value={form.weight_kg} onChange={e=>update('weight_kg',e.target.value)}/></div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="fade-in">
            <div className="input-group"><label className="input-label">Pickup Address *</label>
              <input className="input" placeholder="Street, Barangay" value={form.pickup_address} onChange={e=>update('pickup_address',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">City</label>
              <select className="input" value={form.pickup_city} onChange={e=>update('pickup_city',e.target.value)}><option>Manila</option><option>Bohol</option><option>Other</option></select></div>
          </div>
        )}

        {step === 2 && (
          <div className="fade-in">
            <div className="input-group"><label className="input-label">Delivery Address *</label>
              <input className="input" placeholder="Street, Barangay" value={form.delivery_address} onChange={e=>update('delivery_address',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">City</label>
              <select className="input" value={form.delivery_city} onChange={e=>update('delivery_city',e.target.value)}><option>Manila</option><option>Bohol</option><option>Other</option></select></div>
            <div className="input-group"><label className="input-label">Recipient Name *</label>
              <input className="input" placeholder="Full name" value={form.recipient_name} onChange={e=>update('recipient_name',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">Recipient Phone</label>
              <input className="input" type="tel" placeholder="09XX XXX XXXX" value={form.recipient_phone} onChange={e=>update('recipient_phone',e.target.value)}/></div>
            <div className="input-group"><label className="input-label">Special Instructions</label>
              <textarea className="input" placeholder="Handle with care, fragile items, delivery notes..." value={form.special_instructions} onChange={e=>update('special_instructions',e.target.value)} rows={3}/></div>
          </div>
        )}

        {step === 3 && (
          <div className="fade-in">
            <div className="card" style={{marginBottom:16}}>
              <p className="fw-700" style={{marginBottom:12}}>📋 Order Summary</p>
              <div style={{display:'grid',gap:8}}>
                <div className="flex justify-between"><span className="text-sm color-secondary">Item</span><span className="text-sm fw-600">{form.item_description}</span></div>
                <div className="flex justify-between"><span className="text-sm color-secondary">Category</span><span className="text-sm">{form.item_category}</span></div>
                <div className="flex justify-between"><span className="text-sm color-secondary">Size / Qty</span><span className="text-sm">{form.item_size} × {form.item_count}</span></div>
                {form.weight_kg && <div className="flex justify-between"><span className="text-sm color-secondary">Weight</span><span className="text-sm">{form.weight_kg} kg</span></div>}
                <div className="divider"/>
                <div className="flex justify-between"><span className="text-sm color-secondary">From</span><span className="text-sm">{form.pickup_address}, {form.pickup_city}</span></div>
                <div className="flex justify-between"><span className="text-sm color-secondary">To</span><span className="text-sm">{form.delivery_address}, {form.delivery_city}</span></div>
                <div className="flex justify-between"><span className="text-sm color-secondary">Recipient</span><span className="text-sm">{form.recipient_name}</span></div>
                {form.special_instructions && <><div className="divider"/><p className="text-xs color-secondary">Instructions</p><p className="text-sm">{form.special_instructions}</p></>}
                <div className="divider"/>
                <div className="flex justify-between"><span className="fw-600">Est. Price</span><span className="fw-700" style={{color:'var(--primary)'}}>₱{estPrice.toFixed(0)}</span></div>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-3" style={{marginTop:20}}>
          {step > 0 && <button className="btn btn-secondary" onClick={()=>setStep(s=>s-1)} style={{flex:1}}><ChevronLeft size={16}/> Back</button>}
          {step < 3 ? (
            <button className="btn btn-primary" onClick={()=>setStep(s=>s+1)} style={{flex:1}}>Next <ChevronRight size={16}/></button>
          ) : (
            <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={loading} style={{flex:1}}>
              {loading ? <div className="loading-spinner" style={{width:18,height:18,borderWidth:2}}/> : '✓ Confirm Booking'}
            </button>
          )}
        </div>
      </div>
    </>
  )
}
