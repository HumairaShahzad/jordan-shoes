import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Hi! Ask me about shoes, sizes, or your orders.' },
  ]);

  const send = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    setMessages((m) => [...m, { from: 'user', text }]);
    setInput('');
    setSending(true);
    try {
      const { data } = await api.post('/chat', { message: text });
      setMessages((m) => [...m, { from: 'bot', text: data.reply, products: data.products }]);
    } catch {
      setMessages((m) => [...m, { from: 'bot', text: 'Sorry, I could not reach the server.' }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button className="chat-fab" onClick={() => setOpen((v) => !v)} aria-label="Open chat">
        {open ? '×' : '💬'}
      </button>

      {open && (
        <div className="chat-panel" role="dialog" aria-label="Shop assistant">
          <div className="chat-header">Shop assistant</div>

          <div className="chat-body">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg chat-${m.from}`}>
                <p>{m.text}</p>
                {m.products?.map((p) => (
                  <Link key={p.id} to={`/product/${p.id}`} className="chat-product">
                    {p.name} · ${p.price.toFixed(2)}
                  </Link>
                ))}
              </div>
            ))}
            {sending && <p className="hint">Typing...</p>}
          </div>

          <form className="chat-form" onSubmit={send}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about shoes or sizes"
            />
            <button className="btn-primary" type="submit" disabled={sending}>Send</button>
          </form>
        </div>
      )}
    </>
  );
}