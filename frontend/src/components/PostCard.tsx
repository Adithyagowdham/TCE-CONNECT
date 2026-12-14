import { useState } from 'react';
import { Heart, MessageCircle, Bookmark, Trash2, Edit3, Check, X } from 'lucide-react';
import { PostItem, User } from '../types';
import { apiFetch, getMediaUrl } from '../services/api';

interface PostCardProps {
  post: PostItem;
  currentUser: User;
  onUpdate: (updated: PostItem) => void;
  onDelete: (postId: string) => void;
  onOpenProfile: (userId: string) => void;
}

export function PostCard({ post, currentUser, onUpdate, onDelete, onOpenProfile }: PostCardProps) {
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption);

  const isOwner = post.author?._id === currentUser._id || currentUser.role === 'admin';

  async function toggleLike() {
    try {
      const res = await apiFetch<{ liked: boolean; likesCount: number }>(`/posts/${post._id}/like`, {
        method: 'POST',
      });
      onUpdate({ ...post, isLiked: res.liked, likesCount: res.likesCount });
    } catch {
      // ignore
    }
  }

  async function toggleSave() {
    try {
      const res = await apiFetch<{ saved: boolean }>(`/posts/${post._id}/save`, {
        method: 'POST',
      });
      onUpdate({ ...post, isSaved: res.saved });
    } catch {
      // ignore
    }
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const res = await apiFetch<{ comment: any }>(`/posts/${post._id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text: commentText.trim() }),
      });
      onUpdate({
        ...post,
        commentsCount: post.commentsCount + 1,
        comments: [...(post.comments || []), res.comment],
      });
      setCommentText('');
      setShowComments(true);
    } catch {
      // ignore
    }
  }

  async function handleSaveEdit() {
    try {
      await apiFetch(`/posts/${post._id}`, {
        method: 'PUT',
        body: JSON.stringify({ caption: editCaption }),
      });
      onUpdate({ ...post, caption: editCaption });
      setEditing(false);
    } catch {
      // ignore
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this post?')) return;
    try {
      await apiFetch(`/posts/${post._id}`, { method: 'DELETE' });
      onDelete(post._id);
    } catch {
      // ignore
    }
  }

  return (
    <article className="card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          onClick={() => onOpenProfile(post.author._id)}
        >
          {post.author?.avatarUrl ? (
            <img src={getMediaUrl(post.author.avatarUrl)} alt={post.author.name} className="avatar" />
          ) : (
            <div className="avatar">{post.author?.name?.charAt(0).toUpperCase() || 'T'}</div>
          )}
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{post.author?.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {post.author?.department} • {post.author?.academicYear}
            </div>
          </div>
        </div>

        {isOwner && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setEditing((v) => !v)}
              title="Edit post"
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)' }}
            >
              <Edit3 size={16} />
            </button>
            <button
              onClick={handleDelete}
              title="Delete post"
              style={{ background: 'transparent', border: 'none', color: 'var(--danger)' }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      {post.imageUrl && (
        <div style={{ marginBottom: 12, borderRadius: 12, overflow: 'hidden', background: 'var(--bg)' }}>
          <img
            src={getMediaUrl(post.imageUrl)}
            alt="Post"
            style={{ width: '100%', maxHeight: 460, objectFit: 'cover', display: 'block' }}
          />
        </div>
      )}

      {editing ? (
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            className="input"
            value={editCaption}
            onChange={(e) => setEditCaption(e.target.value)}
          />
          <button className="btn btn-primary" onClick={handleSaveEdit}>
            <Check size={16} />
          </button>
          <button className="btn btn-outline" onClick={() => setEditing(false)}>
            <X size={16} />
          </button>
        </div>
      ) : (
        post.caption && (
          <p style={{ fontSize: 14, marginBottom: 10, whiteSpace: 'pre-wrap' }}>{post.caption}</p>
        )
      )}

      {post.hashtags?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {post.hashtags.map((tag) => (
            <span
              key={tag}
              style={{
                fontSize: 12,
                color: 'var(--navy)',
                background: 'var(--gold-soft)',
                padding: '2px 8px',
                borderRadius: 999,
                fontWeight: 600,
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 10,
          borderTop: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <button
            onClick={toggleLike}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: 'none',
              color: post.isLiked ? '#E11D48' : 'var(--text)',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <Heart size={19} fill={post.isLiked ? '#E11D48' : 'none'} />
            {post.likesCount}
          </button>

          <button
            onClick={() => setShowComments((v) => !v)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'transparent',
              border: 'none',
              color: 'var(--text)',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            <MessageCircle size={19} />
            {post.commentsCount}
          </button>
        </div>

        <button
          onClick={toggleSave}
          style={{
            background: 'transparent',
            border: 'none',
            color: post.isSaved ? 'var(--gold)' : 'var(--text)',
          }}
          title={post.isSaved ? 'Saved' : 'Save post'}
        >
          <Bookmark size={19} fill={post.isSaved ? 'var(--gold)' : 'none'} />
        </button>
      </div>

      {showComments && (
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
            {(post.comments || []).map((c) => (
              <div key={c._id} style={{ fontSize: 13 }}>
                <strong>{c.author?.name}: </strong>
                <span>{c.text}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleComment} style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Post
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
