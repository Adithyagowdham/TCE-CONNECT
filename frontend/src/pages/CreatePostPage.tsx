import { useState } from 'react';
import { ImagePlus, Send } from 'lucide-react';
import { apiFetch } from '../services/api';

export function CreatePostPage({ onCreated }: { onCreated: () => void }) {
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!caption.trim() && !file) {
      setError('Please add a caption or select a photo.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('caption', caption);
      formData.append('hashtags', hashtags);
      if (file) formData.append('image', file);

      await apiFetch('/posts', { method: 'POST', body: formData });
      setCaption('');
      setHashtags('');
      setFile(null);
      setPreview('');
      onCreated();
    } catch (err: any) {
      setError(err.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Create Campus Post</h2>

      {error && (
        <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 10 }}>{error}</div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label
          style={{
            border: '2px dashed var(--border)',
            borderRadius: 12,
            padding: 24,
            textAlign: 'center',
            cursor: 'pointer',
            background: 'var(--bg)',
          }}
        >
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              style={{ maxHeight: 320, maxWidth: '100%', borderRadius: 10, objectFit: 'contain' }}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
              <ImagePlus size={32} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>Click to upload a photo (stored locally)</span>
            </div>
          )}
          <input type="file" accept="image/*" hidden onChange={handleFileChange} />
        </label>

        <textarea
          className="textarea"
          rows={4}
          placeholder="Write a caption for TCE students..."
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />

        <input
          className="input"
          placeholder="Hashtags (e.g., tce, hackathon, cse, placements)"
          value={hashtags}
          onChange={(e) => setHashtags(e.target.value)}
        />

        <button type="submit" className="btn btn-primary" disabled={loading}>
          <Send size={16} /> {loading ? 'Publishing...' : 'Share Post'}
        </button>
      </form>
    </div>
  );
}
