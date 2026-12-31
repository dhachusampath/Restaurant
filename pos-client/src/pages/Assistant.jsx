import { useState } from 'react';
import { api } from '../api.js';

export default function Assistant() {
  const [chat, setChat] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function ask(e) {
    e.preventDefault();
    const prompt = text.trim();
    if (!prompt || busy) return;
    setChat((c) => [...c, { from: 'me', text: prompt }]);
    setText('');
    setBusy(true);
    let reply;
    try { reply = (await api('/ai/chat', { method: 'POST', body: { prompt } })).reply; }
    catch (err) { reply = err.message; }
    setChat((c) => [...c, { from: 'ai', text: reply }]);
    setBusy(false);
  }
  return (
    <div className="chat">
      <h1>Assistant</h1>
      <div className="messages" aria-live="polite">
        {!chat.length && <p className="muted">Try “What are the active orders?” Each question is answered on its own.</p>}
        {chat.map((m, i) => <p key={i} className={`msg ${m.from}`}>{m.text}</p>)}
        {busy && <p className="muted">Checking…</p>}
      </div>
      <form onSubmit={ask}>
        <input aria-label="Your question" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about tables or orders" />
        <button className="primary" disabled={busy}>Ask</button>
      </form>
    </div>
  );
}
