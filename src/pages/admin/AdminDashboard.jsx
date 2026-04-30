import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import { Ship, Package, Users, CheckCircle, ArrowRight, Plus, TrendingUp, Clock } from 'lucide-react'
import { format } from 'date-fns'

export default function AdminDashboard() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({customers:0,activeBookings:0,inTransit:0,delivered:0})
  const [activeTrip, setActiveTrip] = useState(null)
  const [recentBookings, setRecentBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
    const sub = supabase.channel('admin-dash').on('postgres_changes',{event:'*',schema:'public',table:'bookings'},()=>loadData()).on('postgres_changes',{event:'*',schema:'public',table:'trips'},()=>loadData()).subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  const loadData = async () => {
    const [customersRes, activeRes, transitRes, deliveredRes, tripRes, bookingsRes] = await Promise.all([
      supabase.from('profiles').select('*',{count:'exact',head:true}).eq('role','customer'),
      supabase.from('bookings').select('*',{count:'exact',head:true}).not('status','in','("delivered","cancelled")'),
      supabase.from('bookings').select('*',{count:'exact',head:true}).eq('status','in_transit'),
      supabase.from('bookings').select('*',{count:'exact',head:true}).eq('status','delivered'),
      supabase.from('trips').select('*').not('status','in','("completed","cancelled")').order('departure_date',{ascending:true}).limit(1),
      supabase.from('bookings').select('*,profiles!customer_id(full_name),trips(origin,destination)').order('created_at',{ascending:false}).limit(5)
    ])
    setStats({customers:customersRes.count||0,activeBookings:activeRes.count||0,inTransit:transitRes.count||0,delivered:deliveredRes.count||0})
    setActiveTrip(tripRes.data?.[0]||null)
    setRecentBookings(bookingsRes.data||[])
    setLoading(false)
  }

  const statusColors = {pending:'badge-neutral',confirmed:'badge-primary',pickup_scheduled:'badge-warning',picked_up:'badge-accent',in_transit:'badge-primary badge-pulse',out_for_delivery:'badge-accent badge-pulse',delivered:'badge-success',cancelled:'badge-danger'}

  if (loading) return (<div className="page-content"><div className="skeleton skeleton-title"/><div className="stats-grid">{[1,2,3,4].map(i=><div key={i} className="skeleton" style={{height:80,borderRadius:'var(--radius)'}}/>)}</div></div>)

  return (
    <div className="page-content fade-in">
      <div className="page-header">
        <p className="text-sm color-secondary">Admin Dashboard</p>
        <h1 className="page-title">Ship2Door ⛴️</h1>
      </div>

      <div className="stats-grid">
        <div className="card stat-card"><div className="stat-value" style={{color:'var(--primary)'}}>{stats.customers}</div><div className="stat-label">Customers</div></div>
        <div className="card stat-card"><div className="stat-value" style={{color:'var(--accent)'}}>{stats.activeBookings}</div><div className="stat-label">Active Orders</div></div>
        <div className="card stat-card"><div className="stat-value" style={{color:'var(--warning)'}}>{stats.inTransit}</div><div className="stat-label">In Transit</div></div>
        <div className="card stat-card"><div className="stat-value" style={{color:'var(--success)'}}>{stats.delivered}</div><div className="stat-label">Delivered</div></div>
      </div>

      {activeTrip && (
        <div className="card card-elevated" onClick={()=>navigate(`/admin/trips/${activeTrip.id}`)} style={{marginBottom:16,cursor:'pointer',background:'linear-gradient(135deg,hsl(222,65%,54%),hsl(222,72%,42%))',color:'#fff'}}>
          <div className="flex justify-between items-center" style={{marginBottom:8}}>
            <div>
              <p className="text-xs" style={{opacity:0.8,textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:600}}>Active Trip</p>
              <div className="flex items-center gap-2" style={{marginTop:4}}>
                <span className="fw-700" style={{fontSize:'1.0625rem'}}>{activeTrip.origin}</span>
                <ArrowRight size={14} style={{opacity:0.7}}/>
                <span className="fw-700" style={{fontSize:'1.0625rem'}}>{activeTrip.destination}</span>
              </div>
            </div>
            <span className="badge" style={{background:'hsla(0,0%,100%,0.2)',color:'#fff'}}>{activeTrip.status.replace(/_/g,' ')}</span>
          </div>
          <p className="text-xs" style={{opacity:0.7}}><Clock size={12}/> Departure: {format(new Date(activeTrip.departure_date),'MMM d, yyyy')}</p>
        </div>
      )}

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:20}}>
        <button className="card" onClick={()=>navigate('/admin/trips')} style={{textAlign:'center',cursor:'pointer',border:'none',padding:14}}>
          <Plus size={20} style={{color:'var(--primary)',marginBottom:4}}/><p className="text-xs fw-600">New Trip</p>
        </button>
        <button className="card" onClick={()=>navigate('/admin/announcements')} style={{textAlign:'center',cursor:'pointer',border:'none',padding:14}}>
          <TrendingUp size={20} style={{color:'var(--accent)',marginBottom:4}}/><p className="text-xs fw-600">Announce</p>
        </button>
        <button className="card" onClick={()=>navigate('/admin/customers')} style={{textAlign:'center',cursor:'pointer',border:'none',padding:14}}>
          <Users size={20} style={{color:'var(--warning)',marginBottom:4}}/><p className="text-xs fw-600">Customers</p>
        </button>
      </div>

      {recentBookings.length > 0 && (
        <>
          <div className="flex justify-between items-center" style={{marginBottom:10}}>
            <span className="section-title" style={{margin:0}}>Recent Bookings</span>
            <button className="btn btn-ghost btn-sm" onClick={()=>navigate('/admin/bookings')} style={{fontSize:'0.75rem'}}>See All</button>
          </div>
          {recentBookings.map(b => (
            <div key={b.id} className="card" style={{marginBottom:8,cursor:'pointer'}} onClick={()=>navigate(`/admin/bookings/${b.id}`)}>
              <div className="flex justify-between items-center">
                <div style={{flex:1,minWidth:0}}>
                  <p className="fw-600 text-sm truncate">{b.item_description||'Package'}</p>
                  <p className="text-xs color-tertiary">{b.profiles?.full_name} · {b.trips?.origin}→{b.trips?.destination}</p>
                </div>
                <span className={`badge ${statusColors[b.status]||'badge-neutral'}`}>{b.status.replace(/_/g,' ')}</span>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
