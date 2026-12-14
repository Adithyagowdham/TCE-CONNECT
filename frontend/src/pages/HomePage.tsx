import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { apiFetch, getMediaUrl } from '../services/api';
import { getOfflineCache, saveOfflineCache } from '../services/offlineDb';
import { PostItem, StoryItem, User } from '../types';
import { PostCard } from '../components/PostCard';

interface HomePageProps {
  currentUser: User;
  onOpenProfile: (userId: string) => void;
}

export function HomePage({ currentUser, onOpenProfile }: HomePageProps) {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineNotice, setOfflineNotice] = useState(false);

  useEffect(() => {
    loadFeed();
  }, []);

  async function loadFeed() {
    setLoading(true);
    try {
      const [feedRes, storyRes] = await Promise.all([
        apiFetch<{ posts: PostItem[] }>('/posts/feed'),
        apiFetch<{ stories: StoryItem[] }>('/stories'),
      ]);
      setPosts(feedRes.posts);
      setStories(storyRes.stories);
      setOfflineNotice(false);
      await saveOfflineCache('feed_posts', feedRes.posts);
      await saveOfflineCache('feed_stories', storyRes.stories);
    } catch {
      const cachedPosts = await getOfflineCache<PostItem[]>('feed_posts');
      const cachedStories = await getOfflineCache<StoryItem[]>('feed_stories');
      if (cachedPosts) setPosts(cachedPosts);
      if (cachedStories) setStories(cachedStories);
      setOfflineNotice(true);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddStory(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('media', file);
    try {
      const res = await apiFetch<{ story: StoryItem }>('/stories', {
        method: 'POST',
        body: formData,
      });
      setStories((prev) => [res.story, ...prev]);
    } catch {
      alert('Failed to upload story');
    }
  }

  return (
    <div>
      {offlineNotice && (
        <div
          className="card"
          style={{
            background: 'var(--gold-soft)',
            borderColor: 'var(--gold)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Showing cached offline feed from IndexedDB. Reconnect to LAN to sync new posts.
        </div>
      )}

      {/* Stories Bar */}
      <div className="stories-bar">
        <label className="story-item" title="Add Story">
          <div
            className="avatar"
            style={{
              width: 54,
              height: 54,
              border: '2px dashed var(--gold)',
              background: 'var(--bg)',
              color: 'var(--navy)',
            }}
          >
            <Plus size={22} />
          </div>
          <span style={{ fontSize: 11, fontWeight: 600 }}>Your Story</span>
          <input type="file" accept="image/*" hidden onChange={handleAddStory} />
        </label>

        {stories.map((story) => (
          <div key={story._id} className="story-item" onClick={() => setActiveStory(story)}>
            <div className="story-ring">
              {story.author?.avatarUrl ? (
                <img
                  src={getMediaUrl(story.author.avatarUrl)}
                  alt={story.author.name}
                  className="avatar"
                  style={{ width: 50, height: 50, border: '2px solid var(--surface)' }}
                />
              ) : (
                <div
                  className="avatar"
                  style={{ width: 50, height: 50, border: '2px solid var(--surface)' }}
                >
                  {story.author?.name?.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <span
              style={{
                fontSize: 11,
                maxWidth: 66,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {story.author?.name?.split(' ')[0]}
            </span>
          </div>
        ))}
      </div>

      {/* Story Modal */}
      {activeStory && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={() => setActiveStory(null)}
        >
          <div
            style={{ position: 'relative', maxWidth: 420, width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveStory(null)}
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                background: 'rgba(0,0,0,0.6)',
                color: '#fff',
                border: 'none',
                borderRadius: '50%',
                width: 34,
                height: 34,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} />
            </button>
            <img
              src={getMediaUrl(activeStory.mediaUrl)}
              alt="Story"
              style={{ width: '100%', borderRadius: 16, maxHeight: '80vh', objectFit: 'contain' }}
            />
            <div style={{ color: '#fff', marginTop: 10, textAlign: 'center', fontWeight: 600 }}>
              {activeStory.author?.name} • {activeStory.author?.department}
            </div>
          </div>
        </div>
      )}

      {/* Feed */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading campus feed...
        </div>
      ) : posts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          No posts yet. Be the first TCE student to share something!
        </div>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post._id}
            post={post}
            currentUser={currentUser}
            onUpdate={(updated) =>
              setPosts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
            }
            onDelete={(id) => setPosts((prev) => prev.filter((p) => p._id !== id))}
            onOpenProfile={onOpenProfile}
          />
        ))
      )}
    </div>
  );
}
