import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { Button, Feedback, PageState } from '../components/ui';
import MarketplaceProductImage from '../components/MarketplaceProductImage';

const socketUrl = import.meta.env.DEV
  ? window.location.origin
  : import.meta.env.VITE_SOCKET_URL;

const mergeMessages = (current, incoming) => {
  const messages = [...current];
  incoming.forEach((message) => {
    const index = messages.findIndex((item) => item._id === message._id
      || (message.clientMessageId && item.clientMessageId === message.clientMessageId));
    if (index === -1) messages.push(message);
    else messages[index] = { ...messages[index], ...message };
  });
  return messages.sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt));
};

const newClientMessageId = () => globalThis.crypto?.randomUUID?.()
  || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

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
  const [onlineUsers, setOnlineUsers] = useState({});
  const [typingUser, setTypingUser] = useState(null);
  const socketRef = useRef(null);
  const pendingMessageRef = useRef(null);
  const typingTimerRef = useRef(null);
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
    if (!socketUrl) {
      api.get(`/messages/${active}`)
        .then(({ data }) => {
          if (current) setThread({ id: active, messages: data.data.messages, error: '' });
        })
        .catch((error) => {
          if (current) setThread({ id: active, messages: [], error: error.message || 'Unable to load this conversation.' });
        });
      return () => { current = false; };
    }

    let refreshingCredentials = false;
    let authRefreshAttempted = false;
    let threadLoaded = false;
    const pendingMessages = [];
    const socket = io(socketUrl, {
      withCredentials: true,
      autoConnect: false,
      reconnection: true,
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    const refreshThread = async () => {
      try {
        const { data } = await api.get(`/messages/${active}`);
        if (!current) return;
        const messages = data.data.messages;
        pendingMessages.forEach((message) => {
          if (!messages.some((item) => item._id === message._id)) messages.push(message);
        });
        setThread((state) => ({
          id: active,
          messages: mergeMessages(state.id === active ? state.messages : [], messages),
          error: ''
        }));
        threadLoaded = true;
      } catch (error) {
        if (current) setThread({ id: active, messages: [], error: error.message || 'Unable to load this conversation.' });
        threadLoaded = true;
      }
    };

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
        void refreshThread();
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
        socket.disconnect();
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
      const reconnecting = reason !== 'io client disconnect' && socket.active;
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
      } else {
        setThread((state) => state.id === active
          ? { ...state, messages: mergeMessages(state.messages, [message]) }
          : state);
      }
      const own = message.sender?._id === user?.id;
      if (!own) {
        const event = document.visibilityState === 'visible' && document.hasFocus() ? 'message:read' : 'message:delivered';
        socket.emit(event, { conversationId: active, messageId: message._id });
      }
    });
    socket.on('message:status', ({ conversationId, messageId, status, timestamp }) => {
      if (!current || conversationId !== active) return;
      setThread((state) => {
        if (state.id !== active) return state;
        return {
          ...state,
          messages: state.messages.map((message) => message._id === messageId ? {
            ...message,
            ...(status === 'delivered' && { deliveredAt: timestamp }),
            ...(status === 'read' && { deliveredAt: message.deliveredAt || timestamp, readAt: timestamp })
          } : message)
        };
      });
    });
    socket.on('presence:update', ({ userId, online }) => {
      if (current) setOnlineUsers((state) => ({ ...state, [userId]: online }));
    });
    socket.on('notification:new', () => {
      if (current) window.dispatchEvent(new CustomEvent('campus-cart:notification'));
    });
    socket.on('typing:update', ({ userId, typing }) => {
      if (!current || userId === user?.id) return;
      setTypingUser(typing ? userId : null);
      clearTimeout(typingTimerRef.current);
      if (typing) typingTimerRef.current = setTimeout(() => setTypingUser(null), 3000);
    });
    void refreshThread();
    void connectWithFreshToken();

    return () => {
      current = false;
      clearTimeout(typingTimerRef.current);
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [active, user?.id]);

  useEffect(() => () => clearTimeout(typingTimerRef.current), []);

  const send = (event) => {
    event.preventDefault();
    const content = text.trim();
    if (!content) return;
    const socket = socketRef.current;
    if (!socket?.connected || socketStatus !== 'connected') {
      setSocketError('Live chat is not connected. Your message was not sent.');
      return;
    }
    if (pendingMessageRef.current?.content !== content) {
      pendingMessageRef.current = { id: newClientMessageId(), content };
    }
    const clientMessageId = pendingMessageRef.current.id;
    setSending(true);
    socket.timeout(10000).emit('message:send', { conversationId: active, content, clientMessageId }, (timeoutError, response) => {
      if (socketRef.current !== socket) return;
      setSending(false);
      if (timeoutError || !response?.success) {
        setSocketError(response?.message || 'Message could not be sent. Try again.');
        return;
      }
      pendingMessageRef.current = null;
      setSocketError('');
      setText((draft) => draft === content ? '' : draft);
      socket.emit('typing:stop', { conversationId: active });
    });
  };

  const handleTyping = (value) => {
    setText(value);
    const socket = socketRef.current;
    if (!active || !socket?.connected) return;
    if (value.trim()) socket.emit('typing:start', { conversationId: active });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => socket.emit('typing:stop', { conversationId: active }), 1200);
  };

  const activeConversation = conversations.find((conversation) => conversation._id === active);
  const otherParticipant = activeConversation?.participants?.find((person) => person._id !== user?.id);
  const activeMessages = thread.id === active ? thread.messages : [];
  const messagesLoading = Boolean(active && thread.id !== active);
  const isTyping = Boolean(otherParticipant && typingUser === otherParticipant._id);
  const isOnline = Boolean(otherParticipant && onlineUsers[otherParticipant._id]);
  const liveSocketStatus = socketUrl ? socketStatus : 'error';
  const liveSocketError = socketUrl ? socketError : 'Live chat is not configured. Set VITE_SOCKET_URL to the deployed backend origin.';
  const connectionLabel = {
    connecting: 'Connecting to live chat…',
    connected: 'Live chat connected',
    reconnecting: 'Reconnecting to live chat…',
    disconnected: 'Live chat disconnected',
    error: 'Live chat unavailable'
  }[liveSocketStatus];

  return (
    <div className="mx-auto grid min-h-[calc(100vh-8rem)] max-w-7xl overflow-hidden border-x border-line bg-white md:grid-cols-[280px_minmax(0,1fr)] grid-cols-1">
      <aside className={`min-w-0 border-r border-line ${active ? 'hidden md:block' : 'block'}`}>
        <div className="border-b border-line p-5"><h1 className="text-xl font-bold">Messages</h1></div>
        {conversationLoading ? <PageState loading title="Loading chats" className="m-4 min-h-40"/> : conversationError
          ? <div className="p-4"><Feedback>{conversationError}</Feedback><Button className="mt-3" onClick={() => setConversationRetry((count) => count + 1)}>Try again</Button></div>
          : conversations.length ? <div className="divide-y divide-line">
            {conversations.map((conversation) => {
              const other = conversation.participants?.find((person) => person._id !== user?.id);
              return <button type="button" className={`flex w-full items-center gap-3 p-3 text-left hover:bg-brand-soft ${active === conversation._id ? 'bg-brand-soft' : ''}`} key={conversation._id} onClick={() => { if (active !== conversation._id) { setThread({ id: null, messages: [], error: '' }); setSocketStatus('connecting'); setSending(false); } setSocketError(''); setActive(conversation._id); }}>
                <span className="relative shrink-0">
                  <div className="size-12 overflow-hidden rounded-xl"><MarketplaceProductImage product={conversation.product}/></div>
                  {onlineUsers[other?._id] && <span className="absolute -bottom-1 -right-1 size-3 rounded-full border-2 border-white bg-green-500" aria-label="Online"/>}
                </span>
                <span className="min-w-0"><strong className="block truncate text-sm">{other?.name || 'Campus member'}</strong><small className="block truncate text-muted">{conversation.product?.title || 'Listing conversation'}</small></span>
              </button>;
            })}
          </div> : <PageState title="No conversations yet" message="Contact a seller from a listing to start a chat." className="m-4 min-h-40"/>}
      </aside>

      <section className={`${active ? 'grid' : 'hidden md:grid'} min-h-[60vh] min-w-0 grid-rows-[auto_minmax(0,1fr)_auto]`}>
        {active ? <>
          <header className="flex items-center gap-3 border-b border-line p-4">
            <Button variant="secondary" className="px-3 md:hidden" aria-label="Back to conversations" onClick={() => { setActive(null); setSocketStatus('disconnected'); setSending(false); }}><ArrowLeft size={18}/></Button>
            <div className="min-w-0"><strong className="block truncate">{otherParticipant?.name || 'Conversation'}</strong><small className="block truncate text-muted">{activeConversation?.product?.title || ''}</small><small className={`block ${isOnline ? 'text-green-700' : 'text-muted'}`} role="status">{isOnline ? 'Online' : 'Offline'} · {connectionLabel}</small></div>
          </header>
          <div className="min-h-0 space-y-3 overflow-y-auto bg-canvas p-4 sm:p-6" aria-live="polite">
            {messagesLoading ? <PageState loading title="Loading messages" className="min-h-40"/> : thread.error ? <PageState title="Messages couldn’t be loaded" message={thread.error}/> : activeMessages.length ? activeMessages.map((message) => {
              const own = message.sender?._id === user?.id;
              const status = message.readAt ? 'Read' : message.deliveredAt ? 'Delivered' : 'Sent';
              const timestamp = new Date(message.createdAt);
              return <div className={`flex ${own ? 'justify-end' : 'justify-start'}`} key={message._id || message.clientMessageId}><div className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${own ? 'rounded-br-sm bg-brand text-white' : 'rounded-bl-sm border border-line bg-white'}`}><p className="whitespace-pre-wrap break-words">{message.content}</p><small className={`mt-1 flex justify-end gap-2 text-xs ${own ? 'text-white/75' : 'text-muted'}`}><time dateTime={timestamp.toISOString()} title={timestamp.toLocaleString()}>{timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>{own && <span title={message.readAt ? new Date(message.readAt).toLocaleString() : message.deliveredAt ? new Date(message.deliveredAt).toLocaleString() : 'Sent'}>{status}</span>}</small></div></div>;
            }) : <PageState title="No messages yet" message="Send a message to start this conversation." className="min-h-40"/>}
            {isTyping && <p className="text-sm italic text-muted" role="status">{otherParticipant?.name || 'They'} is typing…</p>}
          </div>
          <div className="border-t border-line p-3 sm:p-4">
            {liveSocketError && <Feedback className="mb-3">{liveSocketError}</Feedback>}
            <form className="flex gap-2" onSubmit={send}><input className="min-w-0 flex-1 rounded-xl border border-line px-4 py-3 focus:border-brand focus:outline-none" aria-label="Write a message" value={text} onChange={(event) => handleTyping(event.target.value)} placeholder="Write a message..." maxLength="2000"/><Button type="submit" aria-label="Send message" disabled={!text.trim() || sending || liveSocketStatus !== 'connected'}><Send size={18}/><span className="hidden sm:inline">{sending ? 'Sending…' : 'Send'}</span></Button></form>
          </div>
        </> : <PageState title="Select a conversation" message="Choose a chat to view your messages." className="m-5 min-h-40"/>}
      </section>
    </div>
  );
}
