import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Trash2, X, Sparkles } from 'lucide-react';
import { apiFetch } from '../services/api';
import { ChatbotMessage } from '../types';

export function TceBuddy() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatbotMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && messages.length === 0) {
      apiFetch<{ history: ChatbotMessage[] }>('/chatbot/history')
        .then((res) => setMessages(res.history))
        .catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || loading) return;

    const tempUser: ChatbotMessage = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content: prompt,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUser]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch<{ userMessage: ChatbotMessage; botMessage: ChatbotMessage }>('/chatbot/ask', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      });
      setMessages((prev) => [...prev.slice(0, -1), res.userMessage, res.botMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          _id: `err-${Date.now()}`,
          role: 'assistant',
          content: 'Unable to reach backend. Please check your LAN connection.',
          source: 'rule-based',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleClear() {
    try {
      await apiFetch('/chatbot/history', { method: 'DELETE' });
      setMessages([]);
    } catch {
      // ignore
    }
  }

  return (
    <>
      <button
        className="chatbot-fab"
        onClick={() => setOpen((v) => !v)}
        title="TCE Buddy — Offline AI Assistant"
        aria-label="Toggle TCE Buddy"
      >
        {open ? <X size={24} /> : <Bot size={26} />}
      </button>

      {open && (
        <div className="chatbot-panel">
          <div
            style={{
              background: 'var(--navy)',
              color: '#fff',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color="#C5A45D" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>TCE Buddy</div>
                <div style={{ fontSize: 11, color: '#C5A45D' }}>100% Offline AI Assistant</div>
              </div>
            </div>
            <button
              onClick={handleClear}
              title="Clear chat"
              style={{ background: 'transparent', border: 'none', color: '#fff', padding: 4 }}
            >
              <Trash2 size={16} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', marginTop: 24 }}>
                Hi! I'm <strong>TCE Buddy</strong>. Ask me about coding, project ideas, exam prep, or TCE campus FAQs.
              </div>
            )}
            {messages.map((m) => (
              <div
                key={m._id}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '9px 12px',
                  borderRadius: 12,
                  fontSize: 13,
                  whiteSpace: 'pre-wrap',
                  background: m.role === 'user' ? 'var(--navy)' : 'var(--bg)',
                  color: m.role === 'user' ? '#fff' : 'var(--text)',
                  border: m.role === 'assistant' ? '1px solid var(--border)' : 'none',
                }}
              >
                {m.content}
              </div>
            ))}
            {loading && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  padding: '8px 12px',
                  borderRadius: 12,
                  fontSize: 12,
                  background: 'var(--bg)',
                  color: 'var(--text-muted)',
                }}
              >
                TCE Buddy is thinking...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            style={{
              display: 'flex',
              gap: 8,
              padding: 10,
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
            }}
          >
            <input
              className="input"
              placeholder="Ask TCE Buddy..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0 14px' }}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
