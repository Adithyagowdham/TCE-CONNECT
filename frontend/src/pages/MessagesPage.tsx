import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Send } from 'lucide-react';
import { apiFetch, getMediaUrl } from '../services/api';
import { getSocket } from '../services/socket';
import { MessageItem, User } from '../types';

export function MessagesPage({
  currentUser,
  onlineUserIds,
}: {
  currentUser: User;
  onlineUserIds: string[];
}) {
  const [conversations, setConversations] = useState<{ user: User; lastMessage?: MessageItem }[]>([]);
  const [allStudents, setAllStudents] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
    apiFetch<{ users: User[] }>('/users/search').then((res) =>
      setAllStudents(res.users.filter((u) => u._id !== currentUser._id))
    ).catch(() => {});
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handler = (msg: MessageItem) => {
      if (
        selectedUser &&
        ((msg.sender === selectedUser._id && msg.receiver === currentUser._id) ||
          (msg.sender === currentUser._id && msg.receiver === selectedUser._id))
      ) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
      loadConversations();
    };

    socket.on('message:new', handler);
    return () => {
      socket.off('message:new', handler);
    };
  }, [selectedUser, currentUser._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadConversations() {
    try {
      const res = await apiFetch<{ conversations: { user: User; lastMessage?: MessageItem }[] }>(
        '/messages/conversations'
      );
      setConversations(res.conversations);
    } catch {
      // ignore
    }
  }

  async function selectPartner(user: User) {
    setSelectedUser(user);
    try {
      const res = await apiFetch<{ messages: MessageItem[] }>(`/messages/${user._id}`);
      setMessages(res.messages);
    } catch {
      // ignore
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUser || (!text.trim() && !imageFile)) return;

    const formData = new FormData();
    formData.append('text', text.trim());
    if (imageFile) formData.append('image', imageFile);

    try {
      const res = await apiFetch<{ message: MessageItem }>(`/messages/${selectedUser._id}`, {
        method: 'POST',
        body: formData,
      });
      setMessages((prev) => (prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]));
      setText('');
      setImageFile(null);
    } catch {
      alert('Failed to send message');
    }
  }

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'grid', gridTemplateColumns: '220px 1fr', minHeight: 500 }}>
      {/* Left: Conversations & Students */}
      <div style={{ borderRight: '1px solid var(--border)', overflowY: 'auto', maxHeight: 540 }}>
        <div style={{ padding: 12, fontWeight: 700, fontSize: 14, borderBottom: '1px solid var(--border)' }}>
          LAN Chats
        </div>
        {conversations.map((c) => (
          <div
            key={c.user._id}
            onClick={() => selectPartner(c.user)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: 10,
              cursor: 'pointer',
              background: selectedUser?._id === c.user._id ? 'var(--bg)' : 'transparent',
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>
              {c.user.name.charAt(0).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden', flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {c.user.name}
              </div>
              <div style={{ fontSize: 11, color: onlineUserIds.includes(c.user._id) ? 'var(--success)' : 'var(--text-muted)' }}>
                {onlineUserIds.includes(c.user._id) ? 'Online on LAN' : c.user.department}
              </div>
            </div>
          </div>
        ))}

        <div style={{ padding: '10px 12px', fontWeight: 700, fontSize: 12, color: 'var(--text-muted)' }}>
          All Students
        </div>
        {allStudents
          .filter((s) => !conversations.some((c) => c.user._id === s._id))
          .map((s) => (
            <div
              key={s._id}
              onClick={() => selectPartner(s)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                cursor: 'pointer',
                background: selectedUser?._id === s._id ? 'var(--bg)' : 'transparent',
              }}
            >
              <div className="avatar" style={{ width: 30, height: 30, fontSize: 12 }}>
                {s.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{s.name}</div>
            </div>
          ))}
      </div>

      {/* Right: Chat Window */}
      <div style={{ display: 'flex', flexDirection: 'column', height: 540 }}>
        {!selectedUser ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
            Select a TCE student to start real-time LAN messaging
          </div>
        ) : (
          <>
            <div style={{ padding: 12, borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14 }}>
              {selectedUser.name} <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400 }}>({selectedUser.department})</span>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {messages.map((m) => {
                const mine = m.sender === currentUser._id;
                return (
                  <div
                    key={m._id}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      maxWidth: '75%',
                      padding: '8px 12px',
                      borderRadius: 12,
                      background: mine ? 'var(--navy)' : 'var(--bg)',
                      color: mine ? '#fff' : 'var(--text)',
                      fontSize: 13,
                    }}
                  >
                    {m.imageUrl && (
                      <img
                        src={getMediaUrl(m.imageUrl)}
                        alt="Shared"
                        style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, marginBottom: m.text ? 6 : 0, display: 'block' }}
                      />
                    )}
                    {m.text && <div>{m.text}</div>}
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid var(--border)' }}>
              <label className="btn btn-outline" style={{ padding: '0 10px' }} title="Share image">
                <ImagePlus size={16} />
                <input type="file" accept="image/*" hidden onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
              </label>
              <input
                className="input"
                placeholder={imageFile ? `Image: ${imageFile.name}` : 'Type a message...'}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <Send size={16} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
