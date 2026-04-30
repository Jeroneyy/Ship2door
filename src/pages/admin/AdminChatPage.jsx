import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabaseClient'
import TopBar from '../../components/navigation/TopBar'
import { Send } from 'lucide-react'
import { format } from 'date-fns'

export default function AdminChatPage() {
  const { id: customerId } = useParams()
  const { profile } = useAuth()
  const [messages, setMessages] = useState([])
  const [newMsg, setNewMsg] = useState('')
  const [customer, setCustomer] = useState(null)
  const [loading, setLoading] = useState(true)
  const endRef = useRef(null)

  useEffect(() => {
    loadChat()
    const sub = supabase.channel(`admin-chat-${customerId}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},({new:msg}) => {
      if ((msg.sender_id===customerId&&msg.receiver_id===profile.id)||(msg.sender_id===profile.id&&msg.receiver_id===customerId)) {
        setMessages(prev=>[...prev,msg])
        if(msg.sender_id===customerId) supabase.from('messages').update({is_read:true}).eq('id',msg.id).then()
      }
    }).subscribe()
    return () => supabase.removeChannel(sub)
  }, [customerId])

  useEffect(() => { endRef.current?.scrollIntoView({behavior:'smooth'}) }, [messages])

  const loadChat = async () => {
    const [custRes, msgsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id',customerId).single(),
      supabase.from('messages').select('*').or(`and(sender_id.eq.${profile.id},receiver_id.eq.${customerId}),and(sender_id.eq.${customerId},receiver_id.eq.${profile.id})`).order('created_at',{ascending:true})
    ])
    setCustomer(custRes.data); setMessages(msgsRes.data||[])
    await supabase.from('messages').update({is_read:true}).eq('sender_id',customerId).eq('receiver_id',profile.id).eq('is_read',false)
    setLoading(false)
  }

  const sendMessage = async () => {
    if(!newMsg.trim()) return
    const content = newMsg.trim(); setNewMsg('')
    await supabase.from('messages').insert({sender_id:profile.id,receiver_id:customerId,content})
  }

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100dvh'}}>
      <TopBar title={customer?.full_name||'Chat'} showBack />
      <div style={{flex:1,overflowY:'auto',padding:'12px 16px'}}>
        {loading?<div className="text-center mt-4"><div className="loading-spinner" style={{margin:'0 auto'}}/></div>:(
          <div className="chat-container">
            {messages.map(m=>(
              <div key={m.id} className={`chat-bubble ${m.sender_id===profile.id?'chat-sent':'chat-received'}`}>
                <p>{m.content}</p>
                <p className="chat-time">{format(new Date(m.created_at),'h:mm a')}</p>
              </div>
            ))}
            <div ref={endRef}/>
          </div>
        )}
      </div>
      <div className="chat-input-bar" style={{paddingBottom:`calc(12px + var(--safe-bottom))`}}>
        <input className="input" placeholder="Type a message..." value={newMsg} onChange={e=>setNewMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendMessage()} style={{flex:1}}/>
        <button className="btn btn-primary btn-icon" onClick={sendMessage} disabled={!newMsg.trim()}><Send size={18}/></button>
      </div>
    </div>
  )
}
