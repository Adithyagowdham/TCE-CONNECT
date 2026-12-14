import { useEffect, useState } from 'react';
import { Moon, Sun, ShieldCheck, LogOut, Lock } from 'lucide-react';
import { apiFetch } from '../services/api';
import { User } from '../types';

export function SettingsPage({
  currentUser,
  theme,
  onToggleTheme,
  onUserUpdated,
  onLogout,
}: {
  currentUser: User;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [pendingStudents, setPendingStudents] = useState<User[]>([]);

  useEffect(() => {
    if (currentUser.role === 'admin') {
      apiFetch<{ users: User[] }>('/auth/admin/pending')
        .then((res) => setPendingStudents(res.users))
        .catch(() => {});
    }
  }, [currentUser.role]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg('');
    try {
      const res = await apiFetch<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPassMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPassMsg(err.message || 'Failed to change password');
    }
  }

  async function togglePrivacy() {
    try {
      const res = await apiFetch<{ user: User }>('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({ isPrivate: !currentUser.isPrivate }),
      });
      onUserUpdated(res.user);
    } catch {
      // ignore
    }
  }

  async function handleVerifyStudent(userId: string, status: 'approved' | 'rejected') {
    try {
      await apiFetch(`/auth/admin/verify/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setPendingStudents((prev) => prev.filter((u) => u._id !== userId));
    } catch {
      alert('Failed to update verification');
    }
  }

  return (
    <div>
      <div className="card">
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Appearance & Privacy</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span>Theme Mode</span>
          <button className="btn btn-outline" onClick={onToggleTheme}>
            {theme === 'light' ? <><Moon size={16} /> Dark Mode</> : <><Sun size={16} /> Light Mode</>}
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Private Account</span>
          <button className="btn btn-outline" onClick={togglePrivacy}>
            <Lock size={15} /> {currentUser.isPrivate ? 'Private' : 'Public'}
          </button>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Change Password</h3>
        {passMsg && <div style={{ fontSize: 13, marginBottom: 8, color: 'var(--gold)' }}>{passMsg}</div>}
        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="input"
            type="password"
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            placeholder="New Password (min 6 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary">Update Password</button>
        </form>
      </div>

      {currentUser.role === 'admin' && (
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#C5A45D" /> Admin: Pending Student Verifications
          </h3>
          {pendingStudents.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>No pending student verifications.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pendingStudents.map((s) => (
                <div
                  key={s._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 10,
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {s.email} • {s.registerNumber} • {s.department}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-primary" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => handleVerifyStudent(s._id, 'approved')}>
                      Approve
                    </button>
                    <button className="btn btn-danger" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => handleVerifyStudent(s._id, 'rejected')}>
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <button className="btn btn-danger" style={{ width: '100%' }} onClick={onLogout}>
        <LogOut size={16} /> Logout
      </button>
    </div>
  );
}
