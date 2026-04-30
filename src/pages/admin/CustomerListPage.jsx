import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { Search, Users, MapPin, Phone } from 'lucide-react'

export default function CustomerListPage() {
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadCustomers() }, [])
  const loadCustomers = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role','customer').order('created_at',{ascending:false})
    setCustomers(data||[]); setLoading(false)
  }

  const filtered = customers.filter(c => c.full_name?.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search) || c.city?.toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <TopBar title="Customers" />
      <div className="page-content fade-in">
        <div style={{position:'relative',marginBottom:16}}>
          <Search size={16} style={{position:'absolute',left:14,top:'50%',transform:'translateY(-50%)',color:'var(--text-tertiary)'}}/>
          <input className="input" placeholder="Search by name, phone, city..." value={search} onChange={e=>setSearch(e.target.value)} style={{paddingLeft:40}}/>
        </div>
        <p className="text-xs color-tertiary" style={{marginBottom:12}}>{filtered.length} customers</p>
        {loading ? [1,2,3].map(i=><div key={i} className="skeleton" style={{height:60,marginBottom:8,borderRadius:'var(--radius-xs)'}}/>) :
          filtered.map(c => (
            <div key={c.id} className="list-item">
              <div className="avatar">{c.full_name?.[0]||'?'}</div>
              <div className="list-content">
                <p className="list-title">{c.full_name||'Unnamed'}</p>
                <p className="list-subtitle"><Phone size={10}/> {c.phone||'N/A'} · <MapPin size={10}/> {c.city||'N/A'}</p>
              </div>
            </div>
          ))
        }
      </div>
    </>
  )
}
