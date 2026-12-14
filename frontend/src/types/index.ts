export interface User {
  _id: string;
  name: string;
  email: string;
  registerNumber: string;
  department: string;
  academicYear: string;
  bio: string;
  avatarUrl: string;
  role: 'student' | 'admin';
  verificationStatus: 'pending' | 'approved' | 'rejected';
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt?: string;
}

export interface CommentItem {
  _id: string;
  post: string;
  author: Pick<User, '_id' | 'name' | 'avatarUrl' | 'department'>;
  text: string;
  createdAt: string;
}

export interface PostItem {
  _id: string;
  author: Pick<User, '_id' | 'name' | 'avatarUrl' | 'department' | 'academicYear' | 'registerNumber'>;
  caption: string;
  imageUrl: string;
  hashtags: string[];
  department: string;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  comments: CommentItem[];
  createdAt: string;
}

export interface StoryItem {
  _id: string;
  author: Pick<User, '_id' | 'name' | 'avatarUrl' | 'department'>;
  mediaUrl: string;
  caption: string;
  createdAt: string;
}

export interface MessageItem {
  _id: string;
  sender: string;
  receiver: string;
  text: string;
  imageUrl: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  actor: Pick<User, '_id' | 'name' | 'avatarUrl' | 'department'>;
  type: 'like' | 'comment' | 'follow' | 'message' | 'verification';
  post?: string;
  text: string;
  read: boolean;
  createdAt: string;
}

export interface ChatbotMessage {
  _id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'ollama' | 'rule-based';
  createdAt: string;
}
