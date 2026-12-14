import { useEffect, useState } from 'react';
import { Search, Hash } from 'lucide-react';
import { apiFetch, getMediaUrl } from '../services/api';
import { PostItem, User } from '../types';
import { PostCard } from '../components/PostCard';

const DEPTS = ['ALL', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI&DS', 'CSBS', 'ARCH', 'MCA'];

export function ExplorePage({
  currentUser,
  onOpenProfile,
}: {
  currentUser: User;
  onOpenProfile: (userId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('ALL');
  const [activeTag, setActiveTag] = useState('');
  const [students, setStudents] = useState<User[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [trending, setTrending] = useState<{ tag: string; count: number }[]>([]);

  useEffect(() => {
    runSearch();
  }, [department, activeTag]);

  async function runSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    try {
      const [userRes, postRes] = await Promise.all([
        apiFetch<{ users: User[] }>(
          `/users/search?q=${encodeURIComponent(query)}&department=${encodeURIComponent(department)}`
        ),
        apiFetch<{ posts: PostItem[]; trendingHashtags: { tag: string; count: number }[] }>(
          `/posts/explore?q=${encodeURIComponent(query)}&department=${encodeURIComponent(
            department
          )}&hashtag=${encodeURIComponent(activeTag)}`
        ),
      ]);
      setStudents(userRes.users);
      setPosts(postRes.posts);
      setTrending(postRes.trendingHashtags || []);
    } catch {
      // ignore
    }
  }

  return (
    <div>
      <div className="card">
        <form onSubmit={runSearch} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            className="input"
            placeholder="Search students, register no, posts, or hashtags..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Search size={16} />
          </button>
        </form>

        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6 }}>
          {DEPTS.map((d) => (
            <button
              key={d}
              onClick={() => setDepartment(d)}
              className={`btn ${department === d ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '6px 12px', fontSize: 12 }}
            >
              {d}
            </button>
          ))}
        </div>

        {trending.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {activeTag && (
              <button
                className="btn btn-gold"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => setActiveTag('')}
              >
                Clear #{activeTag}
              </button>
            )}
            {trending.map((t) => (
              <button
                key={t.tag}
                onClick={() => setActiveTag(t.tag)}
                className="btn btn-outline"
                style={{ padding: '4px 10px', fontSize: 12 }}
              >
                <Hash size={12} /> {t.tag} ({t.count})
              </button>
            ))}
          </div>
        )}
      </div>

      {students.length > 0 && (
        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Students</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
            {students.map((s) => (
              <div
                key={s._id}
                onClick={() => onOpenProfile(s._id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                {s.avatarUrl ? (
                  <img src={getMediaUrl(s.avatarUrl)} alt={s.name} className="avatar" />
                ) : (
                  <div className="avatar">{s.name.charAt(0).toUpperCase()}</div>
                )}
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {s.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {s.department} • {s.academicYear}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {posts.map((post) => (
        <PostCard
          key={post._id}
          post={post}
          currentUser={currentUser}
          onUpdate={(updated) => setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))}
          onDelete={(id) => setPosts((prev) => prev.filter((p) => p._id !== id))}
          onOpenProfile={onOpenProfile}
        />
      ))}
    </div>
  );
}
