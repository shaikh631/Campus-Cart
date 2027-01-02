import { useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import api from '../services/api';
import { Button, Feedback } from './ui';

export default function MarketplaceAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'assistant', content: 'Ask about finding items or using Campus Cart. Replies use local help and listing data.' }]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const send = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || pending) return;
    const conversation = [...messages, { role: 'user', content }];
    setMessages(conversation);
    setDraft('');
    setPending(true);
    setError('');
    try {
      const { data } = await api.post('/ai/chat', { messages: conversation.slice(-8) });
      setMessages([...conversation, { role: 'assistant', content: data.data.answer }].slice(-8));
    } catch (requestError) {
      setError(requestError.message || 'The assistant is unavailable right now.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 md:bottom-5 sm:right-6">
      {open && <section className="mb-3 grid h-[min(34rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-2xl border border-line bg-white shadow-2xl" aria-label="Campus Cart assistant">
        <header className="flex items-center justify-between border-b border-line p-4">
          <div className="flex items-center gap-2"><Bot size={19} className="text-brand"/><h2 className="font-semibold">Campus Cart assistant</h2></div>
          <Button variant="subtle" className="min-h-9 px-2" aria-label="Close assistant" onClick={() => setOpen(false)}><X size={18}/></Button>
        </header>
        <div className="space-y-3 overflow-y-auto bg-canvas p-4" aria-live="polite">
          {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <p className={`max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${message.role === 'user' ? 'bg-brand text-white' : 'border border-line bg-white'}`}>{message.content}</p>
          </div>)}
          {pending && <p className="text-sm text-muted" role="status">Thinking…</p>}
        </div>
        <div className="border-t border-line p-3">
          {error && <Feedback className="mb-2">{error}</Feedback>}
          <form className="flex gap-2" onSubmit={send}>
            <input className="min-w-0 flex-1 rounded-xl border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none" aria-label="Ask the marketplace assistant" maxLength="1200" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask a question"/>
            <Button type="submit" className="px-3" aria-label="Send question" disabled={pending || !draft.trim()}><Send size={17}/></Button>
          </form>
        </div>
      </section>}
      <Button className="ml-auto grid size-12 place-items-center rounded-full p-0 shadow-lg" aria-expanded={open} aria-label={open ? 'Close assistant' : 'Open marketplace assistant'} onClick={() => setOpen((state) => !state)}><Bot size={21}/></Button>
    </div>
  );
}
