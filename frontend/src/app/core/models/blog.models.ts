export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  colorCode: string;
  icon: string;
  postCount: number;
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
  postCount: number;
}

export interface TagRef {
  name: string;
  slug: string;
}

export interface PostList {
  id: number;
  title: string;
  slug: string;
  summary: string;
  coverImage: string;
  createdAt: string;
  publishedAt?: string;
  isPublished: boolean;
  isFeatured: boolean;
  viewCount: number;
  readingTimeMinutes: number;
  categoryName: string;
  categorySlug: string;
  categoryColor: string;
  authorName: string;
  tags: string[];
  tagDetails: TagRef[];
  commentCount: number;
}

export interface Comment {
  id: number;
  postId: number;
  authorName: string;
  content: string;
  createdAt: string;
  isApproved: boolean;
}

export interface AdminComment {
  id: number;
  postId: number;
  postTitle: string;
  postSlug: string;
  authorName: string;
  authorEmail: string;
  content: string;
  createdAt: string;
  isApproved: boolean;
}

export interface PostDetail {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage: string;
  createdAt: string;
  updatedAt?: string;
  publishedAt?: string;
  isPublished: boolean;
  isFeatured: boolean;
  viewCount: number;
  readingTimeMinutes: number;
  metaTitle?: string;
  metaDescription?: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  authorName: string;
  authorBio?: string;
  authorAvatar?: string;
  tags: string[];
  tagDetails: TagRef[];
  comments: Comment[];
}

export interface CreatePostRequest {
  title: string;
  summary: string;
  content: string;
  coverImage: string;
  isPublished: boolean;
  isFeatured: boolean;
  metaTitle?: string;
  metaDescription?: string;
  categoryId: number;
  tags: string[];
}

export interface UpdatePostRequest extends CreatePostRequest {
  id: number;
}

export interface CreateCategoryRequest {
  name: string;
  description?: string;
  colorCode: string;
  icon: string;
}

export interface CreateCommentRequest {
  postId: number;
  authorName: string;
  authorEmail: string;
  content: string;
}

export interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

export interface NewsletterSubscriber {
  id: number;
  email: string;
  subscribedAt: string;
  isActive: boolean;
}

export interface NewsletterSubscribeResult {
  alreadySubscribed: boolean;
  message: string;
}

export interface DashboardStats {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalViews: number;
  categoriesCount: number;
  totalMessages: number;
  unreadMessages: number;
  pendingComments: number;
  totalComments: number;
  newsletterSubscribers: number;
}

export interface UploadResult {
  url: string;
  fileName: string;
  size: number;
}

export interface AuthResponse {
  token: string;
  username: string;
  email: string;
  fullName: string;
  bio?: string;
  avatarUrl?: string;
  role: string;
  expiresAt: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  role: string;
  fullName: string;
  bio?: string;
  avatarUrl?: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  bio?: string;
  avatarUrl?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface PagedResult<T> {
  items: T[];
  totalItems: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
