import { useEffect, useState } from 'react';
import {
  Home,
  Compass,
  PlusSquare,
  MessageCircle,
  Bell,
  User as UserIcon,
  Settings,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { apiFetch, getMediaUrl } from './services/api';
import { connectSocket, disconnectSocket } from './services/socket';
import { User } from './types';
import { TceLogo } from './components/TceLogo';
import { TceBuddy } from './components/TceBuddy';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { CreatePostPage } from './pages/CreatePostPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

type NavTab = 'home' | 'explore' | 'create' | 'messages' | 'notifications' | 'profile' | 'settings';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [profileUserId, setProfileUserId] = useState<string>('');
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('tce_theme') as 'light' | 'dark') || 'light'
  );
  const [lanConnected, setLanConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tce_theme', theme);
  }, [theme]);

  useEffect(() => {
    const token = localStorage.getItem('tce_token');
    if (!token) {
      setBooting(false);
      return;
    }

    apiFetch<{ user: User }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        setProfileUserId(res.user._id);
        initSocket(token);
      })
      .catch(() => {
        localStorage.removeItem('tce_token');
      })
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (user?.verificationStatus === 'approved') {
      apiFetch<{ users: User[] }>('/users/suggestions')
        .then((res) => setSuggestions(res.users))
        .catch(() => {});
    }
  }, [user?._id, user?.verificationStatus]);

  function initSocket(token: string) {
    const socket = connectSocket(token);
    socket.on('connect', () => setLanConnected(true));
    socket.on('disconnect', () => setLanConnected(false));
    socket.on('users:online', (ids: string[]) => setOnlineUserIds(ids));
  }

  function handleAuthSuccess(loggedInUser: User, token: string) {
    localStorage.setItem('tce_token', token);
    setUser(loggedInUser);
    setProfileUserId(loggedInUser._id);
    initSocket(token);
  }

  function handleLogout() {
    localStorage.removeItem('tce_token');
    disconnectSocket();
    setUser(null);
    setActiveTab('home');
  }

  function openProfile(userId: string) {
    setProfileUserId(userId);
    setActiveTab('profile');
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setVerifyError('');
    try {
      const res = await apiFetch<{ user: User }>('/auth/verify-code', {
        method: 'POST',
        body: JSON.stringify({ code: verifyCode }),
      });
      setUser(res.user);
    } catch (err: any) {
      setVerifyError(err.message || 'Invalid verification code');
    }
  }

  if (booting) {
    return (
      <div className="loading-screen">
        <TceLogo size={72} />
        <div style={{ fontWeight: 800, fontSize: 20, color: 'var(--navy)' }}>TCE CONNECT</div>
        <div style={{ fontSize: 13, color: 'var(--gold)', fontWeight: 600 }}>Your Campus. Your Community.</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  if (user.verificationStatus !== 'approved') {
    return (
      <div className="loading-screen" style={{ padding: 20 }}>
        <div className="card" style={{ maxWidth: 420, width: '100%', textAlign: 'center', padding: 28 }}>
          <ShieldAlert size={44} color="#C5A45D" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>College Verification Required</h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
            Your account (<strong>{user.email}</strong>) is currently{' '}
            <strong>{user.verificationStatus}</strong>. Enter your college-issued verification code or wait for the TCE Administrator to approve your account.
          </p>
          {verifyError && <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 10 }}>{verifyError}</div>}
          <form onSubmit={handleVerifyCode} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              className="input"
              placeholder="Enter Verification Code"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">Verify</button>
          </form>
          <button className="btn btn-outline" style={{ width: '100%' }} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    );
  }

  const navItems: { id: NavTab; label: string; icon: JSX.Element }[] = [
    { id: 'home', label: 'Home', icon: <Home size={20} /> },
    { id: 'explore', label: 'Explore', icon: <Compass size={20} /> },
    { id: 'create', label: 'Create', icon: <PlusSquare size={20} /> },
    { id: 'messages', label: 'Messages', icon: <MessageCircle size={20} /> },
    { id: 'notifications', label: 'Alerts', icon: <Bell size={20} /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="mobile-top-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TceLogo size={32} />
          <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--navy)' }}>TCE CONNECT</span>
        </div>
        <div className="status-pill">
          <span className={`status-dot ${lanConnected ? 'online' : 'offline'}`} />
          {lanConnected ? 'LAN' : 'Offline'}
        </div>
      </header>

      <div className="app-shell">
        {/* Desktop Left Sidebar */}
        <aside className="sidebar">
          <div>
            <div className="brand-header">
              <TceLogo size={42} />
              <div>
                <div className="brand-title">TCE CONNECT</div>
                <div className="brand-sub">Your Campus. Your Community.</div>
              </div>
            </div>

            <nav className="nav-list">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    if (item.id === 'profile') setProfileUserId(user._id);
                    setActiveTab(item.id);
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="status-pill" style={{ justifyContent: 'center' }}>
            {lanConnected ? <Wifi size={14} color="#16A34A" /> : <WifiOff size={14} color="#DC2626" />}
            <span>{lanConnected ? 'LAN Connected' : 'Reconnecting...'}</span>
          </div>
        </aside>

        {/* Central Content */}
        <main className="main-content">
          {activeTab === 'home' && <HomePage currentUser={user} onOpenProfile={openProfile} />}
          {activeTab === 'explore' && <ExplorePage currentUser={user} onOpenProfile={openProfile} />}
          {activeTab === 'create' && <CreatePostPage onCreated={() => setActiveTab('home')} />}
          {activeTab === 'messages' && <MessagesPage currentUser={user} onlineUserIds={onlineUserIds} />}
          {activeTab === 'notifications' && <NotificationsPage />}
          {activeTab === 'profile' && (
            <ProfilePage
              userId={profileUserId || user._id}
              currentUser={user}
              onUserUpdated={setUser}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsPage
              currentUser={user}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              onUserUpdated={setUser}
              onLogout={handleLogout}
            />
          )}
        </main>

        {/* Desktop Right Suggestions Panel */}
        <aside className="right-panel">
          <div className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => openProfile(user._id)}>
              {user.avatarUrl ? (
                <img src={getMediaUrl(user.avatarUrl)} alt={user.name} className="avatar" />
              ) : (
                <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
              )}
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{user.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {user.department} • {user.academicYear}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Suggested TCE Students</div>
            {suggestions.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No new suggestions right now.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {suggestions.map((s) => (
                  <div
                    key={s._id}
                    onClick={() => openProfile(s._id)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                  >
                    <div className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>
                      {s.name.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.department}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        {navItems.slice(0, 6).map((item) => (
          <button
            key={item.id}
            onClick={() => {
              if (item.id === 'profile') setProfileUserId(user._id);
              setActiveTab(item.id);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeTab === item.id ? 'var(--navy)' : 'var(--text-muted)',
              padding: 6,
            }}
            aria-label={item.label}
          >
            {item.icon}
          </button>
        ))}
      </nav>

      {/* Floating TCE Buddy Chatbot */}
      <TceBuddy />
    </>
  );
}

export default App;
