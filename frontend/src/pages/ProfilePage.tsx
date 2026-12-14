import { useEffect, useState } from 'react';
import { Edit3, UserPlus, UserCheck, Bookmark, Grid } from 'lucide-react';
import { apiFetch, getMediaUrl } from '../services/api';
import { PostItem, User } from '../types';

export function ProfilePage({
  userId,
  currentUser,
  onUserUpdated,
}: {
  userId: string;
  currentUser: User;
  onUserUpdated: (user: User) => void;
}) {
  const [profile, setProfile] = useState<User | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostItem[]>([]);
  const [tab, setTab] = useState<'posts' | 'saved'>('posts');
  const [isFollowing, setIsFollowing] = useState(false);
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const isMe = userId === currentUser._id;

  useEffect(() => {
    loadProfile();
  }, [userId]);

  async function loadProfile() {
    try {
      const res = await apiFetch<{ user: User; isFollowing: boolean; posts: PostItem[] }>(
        `/users/${userId}`
      );
      setProfile(res.user);
      setIsFollowing(res.isFollowing);
      setPosts(res.posts);
      setName(res.user.name);
      setBio(res.user.bio || '');
      if (isMe) {
        const savedRes = await apiFetch<{ posts: PostItem[] }>('/posts/saved');
        setSavedPosts(savedRes.posts);
      }
    } catch {
      // ignore
    }
  }

  async function handleFollow() {
    try {
      const res = await apiFetch<{ following: boolean }>(`/users/${userId}/follow`, {
        method: 'POST',
      });
      setIsFollowing(res.following);
      if (profile) {
        setProfile({
          ...profile,
          followersCount: profile.followersCount + (res.following ? 1 : -1),
        });
      }
    } catch {
      // ignore
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', name);
    formData.append('bio', bio);
    if (avatarFile) formData.append('avatar', avatarFile);

    try {
      const res = await apiFetch<{ user: User }>('/users/profile', {
        method: 'PUT',
        body: formData,
      });
      setProfile(res.user);
      onUserUpdated(res.user);
      setEditing(false);
    } catch {
      alert('Failed to update profile');
    }
  }

  if (!profile) {
    return <div className="card">Loading profile...</div>;
  }

  const displayedPosts = tab === 'posts' ? posts : savedPosts;

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          {profile.avatarUrl ? (
            <img
              src={getMediaUrl(profile.avatarUrl)}
              alt={profile.name}
              className="avatar"
              style={{ width: 80, height: 80, fontSize: 28 }}
            />
          ) : (
            <div className="avatar" style={{ width: 80, height: 80, fontSize: 28 }}>
              {profile.name.charAt(0).toUpperCase()}
            </div>
          )}

          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>{profile.name}</h2>
              {isMe ? (
                <button className="btn btn-outline" onClick={() => setEditing((v) => !v)}>
                  <Edit3 size={15} /> Edit Profile
                </button>
              ) : (
                <button
                  className={`btn ${isFollowing ? 'btn-outline' : 'btn-primary'}`}
                  onClick={handleFollow}
                >
                  {isFollowing ? <><UserCheck size={15} /> Following</> : <><UserPlus size={15} /> Follow</>}
                </button>
              )}
            </div>

            <div style={{ fontSize: 13, color: 'var(--gold)', fontWeight: 600, marginTop: 2 }}>
              {profile.department} • {profile.academicYear} • {profile.registerNumber}
            </div>
            <p style={{ fontSize: 13, marginTop: 6 }}>{profile.bio}</p>

            <div style={{ display: 'flex', gap: 18, marginTop: 10, fontSize: 13 }}>
              <span><strong>{profile.postsCount}</strong> posts</span>
              <span><strong>{profile.followersCount}</strong> followers</span>
              <span><strong>{profile.followingCount}</strong> following</span>
            </div>
          </div>
        </div>

        {editing && (
          <form onSubmit={handleSaveProfile} style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            <textarea className="textarea" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Bio" rows={2} />
            <input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} />
            <button type="submit" className="btn btn-primary">Save Changes</button>
          </form>
        )}
      </div>

      {isMe && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button className={`btn ${tab === 'posts' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('posts')}>
            <Grid size={15} /> Posts
          </button>
          <button className={`btn ${tab === 'saved' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('saved')}>
            <Bookmark size={15} /> Saved
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {displayedPosts.map((p) => (
          <div
            key={p._id}
            style={{
              aspectRatio: '1',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: p.imageUrl ? 0 : 10,
              fontSize: 12,
              textAlign: 'center',
            }}
          >
            {p.imageUrl ? (
              <img src={getMediaUrl(p.imageUrl)} alt="Post" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span>{p.caption.slice(0, 80)}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
