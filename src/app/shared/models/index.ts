/* ============================================
   Models - match Spring Boot DTOs
   ============================================ */

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  userId: number;
  email: string;
  fullName: string;
  userType: string;
  profileImage: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  email: string;
  password: string;
  surname: string;
  firstName: string;
 
}

export interface SocialStats {
  likes: number;
  comments: number;
  shares: number;
  reads: number;
  views: number;
}

export interface FeedItem {
  id: number;
  postType: 'devotional' | 'video' | 'general';
  posterName: string;
  topic: string;
  details: string;
  authorName: string;
  authorAvatar: string;
  authorProfileId: number;
  oauthImage?: string;
  devotionDate?: string;
  scriptureRef?: string;
  devotionType?: string;
  mediaUrl?: string;
  thumbnailUrl?: string;
  imageUrls?: string[];
  datetime: string;
  stats: SocialStats;
  likedByCurrentUser: boolean;
}

export interface CommentResponse {
  id: number;
  userId: number;
  userName: string;
  userAvatar: string;
  content: string;
  parentId?: number;
  createdAt: string;
}

export interface CommentRequest {
  postId: number;
  postType: string;
  content: string;
  parentId?: number;
}

export interface SocialActionRequest {
  postId: number;
  postType: string;
  action: 'like' | 'share' | 'read' | 'view';
}

export interface SocialActionResponse {
  ok: boolean;
  action: string;
  count: number;
  toggled: boolean;
  message?: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  userType: string;
  profileImage: string;
}
