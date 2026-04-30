import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { MessageCircle } from 'lucide-react'
import { format } from 'date-fns'

export default function AdminMessagesPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadConversations() }, [])

  const loadConversations = async () => {
    const { data: customers } = await supabase.from('profiles').select('*').eq('role','customer').order('full_name')
    if (!customers?.length) { setLoading(false); return }
    
    const convos = []
    for (const customer of customers) {
      const { data: msgs } = await supabase.from('messages').select('*')
        .or(`and(sender_id.eq.${profile.id},receiver_id.eq.${customer.id}),and(sender_id.eq.${customer.id},receiver_id.eq.${profile.id})`)
        .order('created_at',{ascending:false}).limit(1)
      const { count } = await supabase.from('messages').select('*',{count:'exact',head:true})
        .eq('sender_id',customer.id).eq('receiver_id',profile.id).eq('is_read',false)
      if (msgs?.length || count > 0) convos.push({ customer, lastMessage: msgs?.[0], unread: count||0 })
    }
    convos.sort((a,b) => {
      if(a.unread && !b.unread) return -1
      if(!a.unread && b.unread) return 1
      const aTime = a.lastMessage ? new Date(a.lastMessage.created_at) : 0
      const bTime = b.lastMessage ? new Date(b.lastMessage.created_at) : 0
      return bTime - aTime
    })
    setConversations(convos); setLoading(false)
  }

  return (
    <>
      <TopBar title="Messages" />
      <div className="page-content fade-in">
        {loading ? [1,2,3].map(i=><div key={i} className="skeleton" style={{height:60,marginBottom:8,borderRadius:'var(--radius-xs)'}}/>) :
          conversations.length===0 ? (
            <div className="empty-state" style={{marginTop:60}}><div className="empty-state-icon"><MessageCircle size={32}/></div><p className="empty-state-title">No messages yet</p><p className="empty-state-text">Customer messages will appear here.</p></div>
          ) : conversations.map(c => (
            <div key={c.customer.id} className="list-item" onClick={()=>navigate(`/admin/messages/${c.customer.id}`)}>
              <div className="avatar">{c.customer.full_name?.[0]||'?'}</div>
              <div className="list-content">
                <p className="list-title">{c.customer.full_name}</p>
                <p className="list-subtitle">{c.lastMessage?.content||'No messages'}</p>
              </div>
              <div className="list-trailing">
                {c.lastMessage&&<p className="text-xs color-tertiary">{format(new Date(c.lastMessage.created_at),'h:mm a')}</p>}
                {c.unread>0&&<span className="badge badge-primary" style={{marginTop:4,minWidth:20,justifyContent:'center'}}>{c.unread}</span>}
              </div>
            </div>
          ))
        }
      </div>
    </>
  )
}
