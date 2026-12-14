import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../services/api';
import { NotificationItem } from '../types';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    apiFetch<{ notifications: NotificationItem[] }>('/notifications')
      .then((res) => setNotifications(res.notifications))
      .catch(() => {});
  }, []);

  async function markAllRead() {
    try {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore
    }
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bell size={18} /> Notifications
        </h2>
        <button className="btn btn-outline" style={{ fontSize: 12, padding: '6px 12px' }} onClick={markAllRead}>
          <CheckCheck size={14} /> Mark all read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: 20 }}>
          No notifications yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {notifications.map((n) => (
            <div
              key={n._id}
              style={{
                padding: 12,
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: n.read ? 'transparent' : 'var(--gold-soft)',
                fontSize: 13,
              }}
            >
              <strong>{n.actor?.name}</strong> — {n.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
