import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { Button, Feedback, PageState } from '../components/ui';

const socketUrl = import.meta.env.DEV
  ? window.location.origin
  : import.meta.env.VITE_SOCKET_URL || 'https://campus-cart-94b7.onrender.com';

export default function Messages() {
  const { user } = useAuth();
  const location = useLocation();
  const requestedConversation = location.state?.conversationId || null;
  const [conversationRetry, setConversationRetry] = useState(0);
  const [conversationState, setConversationState] = useState({ key: null, items: [], error: '' });
  const [active, setActive] = useState(requestedConversation);
  const [thread, setThread] = useState({ id: null, messages: [], error: '' });
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [socketError, setSocketError] = useState('');
  const [socketStatus, setSocketStatus] = useState(requestedConversation ? 'connecting' : 'disconnected');
  const socketRef = useRef(null);
  const conversationKey = `${requestedConversation || ''}:${conversationRetry}`;
  const conversationLoading = conversationState.key !== conversationKey;
  const conversationError = conversationLoading ? '' : conversationState.error;
  const conversations = conversationLoading ? [] : conversationState.items;

  useEffect(() => {
    let current = true;
    api.get('/messages/conversations')
      .then(({ data }) => {
        if (!current) return;
        const items = data.data.conversations;
        setConversationState({ key: conversationKey, items, error: '' });
        if (!requestedConversation && items[0]) {
          setSocketStatus('connecting');
          setActive((selected) => selected || items[0]._id);
        }
      })
      .catch((error) => {
        if (current) setConversationState({ key: conversationKey, items: [], error: error.message || 'Unable to load conversations.' });
      });
    return () => { current = false; };
  }, [conversationKey, requestedConversation]);

  useEffect(() => {
    if (!active) return undefined;

    let current = true;
    let refreshingCredentials = false;
    let authRefreshAttempted = false;
    let threadLoaded = false;
    const pendingMessages = [];
    api.get(`/messages/${active}`)
      .then(({ data }) => {
        threadLoaded = true;
        if (!current) return;
        const messages = [...data.data.messages];
        pendingMessages.forEach((message) => {
          if (!messages.some((item) => item._id === message._id)) messages.push(message);
        });
        setThread({ id: active, messages, error: '' });
      })
      .catch((error) => {
        threadLoaded = true;
        if (current) setThread({ id: active, messages: [], error: error.message || 'Unable to load this conversation.' });
      });

    const socket = io(socketUrl, { withCredentials: true, autoConnect: false, reconnection: true });
    socketRef.current = socket;
    const connectWithFreshToken = async () => {
      if (refreshingCredentials) return;
      refreshingCredentials = true;
      try {
        const { data } = await api.get('/auth/socket-token');
        if (!current) return;
        socket.auth = { token: data.data.token };
        setSocketStatus('connecting');
        socket.connect();
      } catch (error) {
        if (current) {
          console.error('[chat] Could not obtain socket credentials', error.message);
          setSocketStatus('error');
          setSocketError(error.message || 'Your session has expired. Sign in again to use live chat.');
        }
      } finally {
        refreshingCredentials = false;
      }
    };

    socket.on('connect', () => {
      if (!current) return;
      authRefreshAttempted = false;
      setSocketStatus('connecting');
      setSocketError('');
      socket.timeout(10000).emit('conversation:join', { conversationId: active }, (timeoutError, response) => {
        if (!current) return;
        if (timeoutError || !response?.success) {
          setSocketStatus('error');
          setSocketError(response?.message || 'Unable to join this conversation.');
          return;
        }
        setSocketStatus('connected');
      });
    });
    socket.on('connect_error', (error) => {
      if (!current) return;
      console.warn('[chat] Socket connection failed', error.message);
      const authenticationFailed = /authentication required|invalid or expired session/i.test(error.message);
      if (authenticationFailed && !authRefreshAttempted) {
        authRefreshAttempted = true;
        setSocketStatus('reconnecting');
        setSocketError('Refreshing your live chat connection…');
        void connectWithFreshToken();
        return;
      }
      setSocketStatus(socket.active ? 'reconnecting' : 'disconnected');
      setSocketError(socket.active
        ? 'Live chat connection interrupted. Reconnecting…'
        : 'Live chat is unavailable. Check your connection and try again.');
    });
    socket.on('disconnect', (reason) => {
      if (!current) return;
      const reconnecting = socket.active;
      setSocketStatus(reconnecting ? 'reconnecting' : 'disconnected');
      setSocketError(reconnecting
        ? 'Live chat connection interrupted. Reconnecting…'
        : `Live chat disconnected (${reason}).`);
    });
    socket.io.on('reconnect_attempt', () => {
      if (current) setSocketStatus('reconnecting');
    });
    socket.io.on('reconnect_failed', () => {
      if (!current) return;
      setSocketStatus('disconnected');
      setSocketError('Could not reconnect to live chat. Check your connection and try again.');
    });
    socket.on('conversation:error', (message) => {
      if (!current) return;
      setSocketStatus('error');
      setSocketError(message || 'Unable to join this conversation.');
    });
    socket.on('message:error', (message) => {
      if (current) setSocketError(message || 'Message could not be sent.');
    });
    socket.on('message:new', (message) => {
      if (!current) return;
      if (!threadLoaded) {
        if (!pendingMessages.some((item) => item._id === message._id)) pendingMessages.push(message);
        return;
      }
      setThread((state) => state.id === active && !state.messages.some((item) => item._id === message._id)
        ? { ...state, messages: [...state.messages, message] }
        : state);
    });
    void connectWithFreshToken();

    return () => {
      current = false;
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [active]);

  const send = (event) => {
    event.preventDefault();
    const content = text.trim();
    if (!content) return;
    const socket = socketRef.current;
    if (!socket?.connected || socketStatus !== 'connected') {
      setSocketError('Live chat is not connected. Your message was not sent.');
      return;
    }
    setSending(true);
    socket.timeout(10000).emit('message:send', { conversationId: active, content }, (timeoutError, response) => {
      if (socketRef.current !== socket) return;
      setSending(false);
      if (timeoutError || !response?.success) {
        setSocketError(response?.message || 'Message could not be sent. Try again.');
        return;
      }
      setSocketError('');
      setText((draft) => draft === content ? '' : draft);
    });
  };

  const activeConversation = conversations.find((conversation) => conversation._id === active);
  const activeMessages = thread.id === active ? thread.messages : [];
  const messagesLoading = Boolean(active && thread.id !== active);
  const connectionLabel = {
    connecting: 'Connecting to live chat…',
    connected: 'Live chat connected',
    reconnecting: 'Reconnecting to live chat…',
    disconnected: 'Live chat disconnected',
    error: 'Live chat unavailable'
  }[socketStatus];
  const connectionColor = socketStatus === 'connected' ? 'text-green-700' : socketStatus === 'error' || socketStatus === 'disconnected' ? 'text-red-700' : 'text-amber-700';

  return (
    <div className={`mx-auto grid min-h-[calc(100vh-8rem)] max-w-7xl overflow-hidden border-x border-line bg-white md:grid-cols-[280px_minmax(0,1fr)] ${active ? 'grid-cols-1' : 'grid-cols-1'}`}>
      <aside className={`min-w-0 border-r border-line ${active ? 'hidden md:block' : 'block'}`}>
        <div className="border-b border-line p-5"><h1 className="text-xl font-bold">Messages</h1></div>
        {conversationLoading ? <PageState loading title="Loading chats" className="m-4 min-h-40"/> : conversationError
          ? <div className="p-4"><Feedback>{conversationError}</Feedback><Button className="mt-3" onClick={() => setConversationRetry((count) => count + 1)}>Try again</Button></div>
          : conversations.length ? <div className="divide-y divide-line">
            {conversations.map((conversation) => {
              const other = conversation.participants?.find((person) => person._id !== user?.id);
              return <button type="button" className={`flex w-full items-center gap-3 p-3 text-left hover:bg-brand-soft ${active === conversation._id ? 'bg-brand-soft' : ''}`} key={conversation._id} onClick={() => { if (active !== conversation._id) { setThread({ id: null, messages: [], error: '' }); setSocketStatus('connecting'); setSending(false); } setSocketError(''); setActive(conversation._id); }}>
                <img className="size-12 shrink-0 rounded-xl bg-brand-soft object-cover" src={conversation.product?.images?.[0] || 'https://placehold.co/100x100/fff0ef/ad2721?text=Item'} alt=""/>
                <span className="min-w-0"><strong className="block truncate text-sm">{other?.name || 'Campus member'}</strong><small className="block truncate text-muted">{conversation.product?.title || 'Listing conversation'}</small></span>
              </button>;
            })}
          </div> : <PageState title="No conversations yet" message="Contact a seller from a listing to start a chat." className="m-4 min-h-40"/>}
      </aside>

      <section className={`${active ? 'grid' : 'hidden md:grid'} min-h-[60vh] min-w-0 grid-rows-[auto_minmax(0,1fr)_auto]`}>
        {active ? <>
          <header className="flex items-center gap-3 border-b border-line p-4">
            <Button variant="secondary" className="px-3 md:hidden" aria-label="Back to conversations" onClick={() => { setActive(null); setSocketStatus('disconnected'); setSending(false); }}><ArrowLeft size={18}/></Button>
            <div className="min-w-0"><strong className="block truncate">{activeConversation?.participants?.find((person) => person._id !== user?.id)?.name || 'Conversation'}</strong><small className="block truncate text-muted">{activeConversation?.product?.title || ''}</small><small className={`block ${connectionColor}`} role="status" aria-live="polite">{connectionLabel}</small></div>
          </header>
          <div className="min-h-0 space-y-3 overflow-y-auto bg-canvas p-4 sm:p-6" aria-live="polite">
            {messagesLoading ? <PageState loading title="Loading messages" className="min-h-40"/> : thread.error ? <PageState title="Messages couldn’t be loaded" message={thread.error}/> : activeMessages.length ? activeMessages.map((message) => {
              const own = message.sender?._id === user?.id;
              return <div className={`flex ${own ? 'justify-end' : 'justify-start'}`} key={message._id}><div className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${own ? 'rounded-br-sm bg-brand text-white' : 'rounded-bl-sm border border-line bg-white'}`}><p className="whitespace-pre-wrap break-words">{message.content}</p><small className={`mt-1 block text-right text-xs ${own ? 'text-red-100' : 'text-muted'}`}>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div></div>;
            }) : <PageState title="No messages yet" message="Send a message to start this conversation." className="min-h-40"/>}
          </div>
          <div className="border-t border-line p-3 sm:p-4">
            {socketError && <Feedback className="mb-3">{socketError}</Feedback>}
            <form className="flex gap-2" onSubmit={send}><input className="min-w-0 flex-1 rounded-xl border border-line px-4 py-3 focus:border-brand focus:outline-none" aria-label="Write a message" value={text} onChange={(event) => setText(event.target.value)} placeholder="Write a message..." maxLength="2000"/><Button type="submit" aria-label="Send message" disabled={!text.trim() || sending || socketStatus !== 'connected'}><Send size={18}/><span className="hidden sm:inline">{sending ? 'Sending…' : 'Send'}</span></Button></form>
          </div>
        </> : <PageState title="Select a conversation" message="Choose a chat to view your messages." className="m-5 min-h-40"/>}
      </section>
    </div>
  );
}
