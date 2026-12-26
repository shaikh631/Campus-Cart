import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Send } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Messages(){
  const {user}=useAuth();const location=useLocation();
  const [conversations,setConversations]=useState([]);const [active,setActive]=useState(location.state?.conversationId||null);const [messages,setMessages]=useState([]);const [text,setText]=useState('');
  const socketRef=useRef(null);
  useEffect(()=>{api.get('/messages/conversations').then(({data})=>{setConversations(data.data.conversations);if(!active&&data.data.conversations[0])setActive(data.data.conversations[0]._id)}).catch(()=>{});},[]);
  useEffect(()=>{
    if(!active)return;
    api.get(`/messages/${active}`).then(({data})=>setMessages(data.data.messages)).catch(()=>setMessages([]));
    const socket=io(import.meta.env.VITE_SOCKET_URL||'http://localhost:5000',{withCredentials:true});
    socketRef.current=socket;socket.on('connect',()=>socket.emit('conversation:join',{conversationId:active}));
    socket.on('message:new',(message)=>setMessages((current)=>[...current,message]));
    return()=>socket.disconnect();
  },[active]);
  const send=(event)=>{event.preventDefault();if(!text.trim())return;socketRef.current?.emit('message:send',{conversationId:active,content:text});setText('')};
  return <div className="messages-page"><aside className="conversation-list"><div className="conversation-heading"><h1>Messages</h1></div>{conversations.map((conversation)=>{const other=conversation.participants?.find((person)=>person._id!==user?.id);return <button className={active===conversation._id?'active':''} key={conversation._id} onClick={()=>setActive(conversation._id)}><img src={conversation.product?.images?.[0]} alt=""/><div><strong>{other?.name||'Campus member'}</strong><small>{conversation.product?.title}</small></div></button>})}{conversations.length===0&&<p className="conversation-empty">No conversations yet.</p>}</aside><section className="chat-panel">{active?<><div className="chat-header"><strong>{conversations.find((c)=>c._id===active)?.product?.title||'Conversation'}</strong></div><div className="chat-messages">{messages.map((message)=><div className={`chat-message ${message.sender?._id===user?.id?'own':''}`} key={message._id}><div>{message.content}</div><small>{new Date(message.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></div>)}</div><form className="chat-input" onSubmit={send}><input value={text} onChange={(e)=>setText(e.target.value)} placeholder="Write a message..."/><button aria-label="Send"><Send size={18}/></button></form></>:<div className="chat-empty"><h2>Select a conversation</h2><p>Choose a chat to view your messages.</p></div>}</section></div>;
}
