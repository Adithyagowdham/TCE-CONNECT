import { Router, Response } from 'express';
import { Post } from '../models/Post';
import { Like } from '../models/Like';
import { Comment } from '../models/Comment';
import { SavedPost } from '../models/SavedPost';
import { User } from '../models/User';
import { Notification } from '../models/Notification';
import { authenticate, requireVerified, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

function extractHashtags(caption: string, extraTags?: string): string[] {
  const fromCaption = (caption.match(/#[a-zA-Z0-9_]+/g) || []).map((t) => t.slice(1).toLowerCase());
  const fromExtra = extraTags
    ? extraTags
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#/, '').trim().toLowerCase())
        .filter(Boolean)
    : [];
  return Array.from(new Set([...fromCaption, ...fromExtra]));
}

async function enrichPosts(posts: any[], userId: string) {
  const postIds = posts.map((p) => p._id);
  const [likes, saves, comments] = await Promise.all([
    Like.find({ post: { $in: postIds }, user: userId }).select('post'),
    SavedPost.find({ post: { $in: postIds }, user: userId }).select('post'),
    Comment.find({ post: { $in: postIds } })
      .populate('author', 'name avatarUrl department')
      .sort({ createdAt: 1 }),
  ]);

  const likedSet = new Set(likes.map((l) => String(l.post)));
  const savedSet = new Set(saves.map((s) => String(s.post)));
  const commentMap = new Map<string, any[]>();
  for (const c of comments) {
    const key = String(c.post);
    if (!commentMap.has(key)) commentMap.set(key, []);
    commentMap.get(key)!.push(c);
  }

  return posts.map((p) => {
    const obj = p.toObject ? p.toObject() : p;
    return {
      ...obj,
      isLiked: likedSet.has(String(p._id)),
      isSaved: savedSet.has(String(p._id)),
      comments: commentMap.get(String(p._id)) || [],
    };
  });
}

router.get('/feed', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const posts = await Post.find()
      .populate('author', 'name avatarUrl department academicYear registerNumber')
      .sort({ createdAt: -1 })
      .limit(50);

    const enriched = await enrichPosts(posts, String(req.user!._id));
    res.json({ posts: enriched });
  } catch {
    res.status(500).json({ message: 'Failed to load feed' });
  }
});

router.get('/explore', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const q = String(req.query.q || '').trim();
    const department = String(req.query.department || '').trim();
    const hashtag = String(req.query.hashtag || '').trim().toLowerCase().replace(/^#/, '');

    const filter: Record<string, unknown> = {};
    if (department && department !== 'ALL') filter.department = department;
    if (hashtag) filter.hashtags = hashtag;
    if (q) {
      filter.$or = [
        { caption: { $regex: q, $options: 'i' } },
        { hashtags: { $regex: q, $options: 'i' } },
      ];
    }

    const posts = await Post.find(filter)
      .populate('author', 'name avatarUrl department academicYear')
      .sort({ likesCount: -1, createdAt: -1 })
      .limit(40);

    const enriched = await enrichPosts(posts, String(req.user!._id));

    const trendingAgg = await Post.aggregate([
      { $unwind: '$hashtags' },
      { $group: { _id: '$hashtags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      posts: enriched,
      trendingHashtags: trendingAgg.map((t) => ({ tag: t._id, count: t.count })),
    });
  } catch {
    res.status(500).json({ message: 'Failed to load explore' });
  }
});

router.get('/saved', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const saved = await SavedPost.find({ user: req.user!._id }).sort({ createdAt: -1 });
    const postIds = saved.map((s) => s.post);
    const posts = await Post.find({ _id: { $in: postIds } })
      .populate('author', 'name avatarUrl department academicYear')
      .sort({ createdAt: -1 });
    const enriched = await enrichPosts(posts, String(req.user!._id));
    res.json({ posts: enriched });
  } catch {
    res.status(500).json({ message: 'Failed to load saved posts' });
  }
});

router.post('/', authenticate, requireVerified, upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    const caption = String(req.body.caption || '').trim();
    const hashtags = extractHashtags(caption, req.body.hashtags);
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

    if (!caption && !imageUrl) {
      res.status(400).json({ message: 'Post must have a caption or an image' });
      return;
    }

    const post = await Post.create({
      author: req.user!._id,
      caption,
      imageUrl,
      hashtags,
      department: req.user!.department,
    });

    await User.findByIdAndUpdate(req.user!._id, { $inc: { postsCount: 1 } });

    const populated = await Post.findById(post._id).populate(
      'author',
      'name avatarUrl department academicYear registerNumber'
    );
    const [enriched] = await enrichPosts([populated!], String(req.user!._id));
    res.status(201).json({ post: enriched });
  } catch {
    res.status(500).json({ message: 'Failed to create post' });
  }
});

router.put('/:id', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      res.status(404).json({ message: 'Post not found' });
      return;
    }
    if (String(post.author) !== String(req.user!._id) && req.user!.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized to edit this post' });
      return;
    }

    const caption = String(req.body.caption ?? post.caption).trim();
    post.caption = caption;
    post.hashtags = extractHashtags(caption, req.body.hashtags);
    await post.save();

    res.json({ post });
  } catch {
    res.status(500).json({ message: 'Failed to update post' });
  }
});

router.delete('/:id', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      res.status(404).json({ message: 'Post not found' });
      return;
    }
    if (String(post.author) !== String(req.user!._id) && req.user!.role !== 'admin') {
      res.status(403).json({ message: 'Not authorized to delete this post' });
      return;
    }

    await Promise.all([
      post.deleteOne(),
      Like.deleteMany({ post: post._id }),
      Comment.deleteMany({ post: post._id }),
      SavedPost.deleteMany({ post: post._id }),
      User.findByIdAndUpdate(post.author, { $inc: { postsCount: -1 } }),
    ]);

    res.json({ message: 'Post deleted' });
  } catch {
    res.status(500).json({ message: 'Failed to delete post' });
  }
});

router.post('/:id/like', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      res.status(404).json({ message: 'Post not found' });
      return;
    }

    const existing = await Like.findOne({ post: post._id, user: req.user!._id });
    if (existing) {
      await existing.deleteOne();
      post.likesCount = Math.max(0, post.likesCount - 1);
      await post.save();
      res.json({ liked: false, likesCount: post.likesCount });
      return;
    }

    await Like.create({ post: post._id, user: req.user!._id });
    post.likesCount += 1;
    await post.save();

    if (String(post.author) !== String(req.user!._id)) {
      await Notification.create({
        recipient: post.author,
        actor: req.user!._id,
        type: 'like',
        post: post._id,
        text: `${req.user!.name} liked your post`,
      });
    }

    res.json({ liked: true, likesCount: post.likesCount });
  } catch {
    res.status(500).json({ message: 'Failed to toggle like' });
  }
});

router.post('/:id/save', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await SavedPost.findOne({ post: req.params.id, user: req.user!._id });
    if (existing) {
      await existing.deleteOne();
      res.json({ saved: false });
      return;
    }
    await SavedPost.create({ post: req.params.id, user: req.user!._id });
    res.json({ saved: true });
  } catch {
    res.status(500).json({ message: 'Failed to toggle save' });
  }
});

router.post('/:id/comments', authenticate, requireVerified, async (req: AuthRequest, res: Response) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) {
      res.status(400).json({ message: 'Comment text is required' });
      return;
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      res.status(404).json({ message: 'Post not found' });
      return;
    }

    const comment = await Comment.create({
      post: post._id,
      author: req.user!._id,
      text,
    });

    post.commentsCount += 1;
    await post.save();

    if (String(post.author) !== String(req.user!._id)) {
      await Notification.create({
        recipient: post.author,
        actor: req.user!._id,
        type: 'comment',
        post: post._id,
        text: `${req.user!.name} commented: "${text.slice(0, 40)}"`,
      });
    }

    const populated = await Comment.findById(comment._id).populate('author', 'name avatarUrl department');
    res.status(201).json({ comment: populated });
  } catch {
    res.status(500).json({ message: 'Failed to add comment' });
  }
});

export default router;
