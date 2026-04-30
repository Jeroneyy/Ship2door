import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { MessageCircle } from 'lucide-react'
import { format } from 'date-fns'

export default function CustomerMessagesPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadConversations() }, [])

  const loadConversations = async () => {
    // Get all admins to message
    const { data: admins } = await supabase.from('profiles').select('*').eq('role','admin')
    if (!admins?.length) { setLoading(false); return }
    
    const convos = []
    for (const admin of admins) {
      const { data: msgs } = await supabase.from('messages').select('*')
        .or(`sender_id.eq.${profile.id},receiver_id.eq.${profile.id}`)
        .or(`sender_id.eq.${admin.id},receiver_id.eq.${admin.id}`)
        .order('created_at',{ascending:false}).limit(1)
      
      const { count } = await supabase.from('messages').select('*',{count:'exact',head:true})
        .eq('receiver_id',profile.id).eq('sender_id',admin.id).eq('is_read',false)

      convos.push({ admin, lastMessage: msgs?.[0] || null, unread: count || 0 })
    }
    setConversations(convos)
    setLoading(false)
  }

  if (loading) return (<><TopBar title="Messages"/><div className="page-content">{[1,2].map(i=><div key={i} className="skeleton" style={{height:60,marginBottom:8,borderRadius:'var(--radius-xs)'}}/>)}</div></>)

  return (
    <>
      <TopBar title="Messages" />
      <div className="page-content fade-in">
        {conversations.length === 0 ? (
          <div className="empty-state" style={{marginTop:60}}>
            <div className="empty-state-icon"><MessageCircle size={32}/></div>
            <p className="empty-state-title">No conversations</p>
            <p className="empty-state-text">Messages with the business owner will appear here.</p>
          </div>
        ) : conversations.map(c => (
          <div key={c.admin.id} className="list-item" onClick={()=>navigate(`/messages/${c.admin.id}`)}>
            <div className="avatar">{c.admin.full_name?.[0]||'A'}</div>
            <div className="list-content">
              <p className="list-title">{c.admin.full_name || 'Business Owner'}</p>
              <p className="list-subtitle">{c.lastMessage ? c.lastMessage.content : 'Start a conversation'}</p>
            </div>
            <div className="list-trailing">
              {c.lastMessage && <p className="text-xs color-tertiary">{format(new Date(c.lastMessage.created_at),'h:mm a')}</p>}
              {c.unread > 0 && <span className="badge badge-primary" style={{marginTop:4,minWidth:20,justifyContent:'center'}}>{c.unread}</span>}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
