export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string;
  followersCount: number;
  followingCount: number;
  bio?: string;
  isOnline?: boolean;
}

export interface Post {
  id: string;
  userId: string;
  creatorName: string;
  creatorAvatar: string;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  likesCount: number;
  savesCount: number;
  createdAt: string;
  likedByMe?: boolean;
  savedByMe?: boolean;
  aspectRatio: string; // Tailwind class e.g., 'aspect-[3/4]', 'aspect-[2/3]', 'aspect-[1/1]', 'aspect-[4/5]'
  is_video?: number;   // 0 for image, 1 for video reel
  media_url?: string;  // Database mirror url mapping for safety
}

export interface AppNotification {
  id: string;
  user_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string;
  type: 'like' | 'comment' | 'follow' | 'share';
  post_id?: string;
  post_title?: string;
  comment_text?: string;
  created_at: string;
  is_read: boolean;
}

