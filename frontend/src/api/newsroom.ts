import api from './axios';

export type PostKind = 'project' | 'win' | 'update';

export interface NewsroomPost {
  id: number;
  kind: PostKind;
  title: string;
  title_tl: string | null;
  body: string;
  body_tl: string | null;
  place: string | null;
  event_date: string | null;
  image_alt: string | null;
  status: 'published' | 'draft';
  has_upload: boolean;
  image_url: string | null;
  facebook_post_id: string | null;
  facebook_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostInput {
  kind: PostKind;
  title: string;
  title_tl?: string;
  body: string;
  body_tl?: string;
  place?: string;
  event_date?: string;
  image_alt?: string;
  status: 'published' | 'draft';
  image?: string | null;
  share_facebook?: boolean;
}

type One = { success: boolean; data: NewsroomPost };
type Many = { success: boolean; data: NewsroomPost[] };

export const getNewsroomPosts = (kind?: PostKind) => api.get<Many>('/newsroom/posts', { params: kind ? { kind } : undefined });
export const getAllNewsroomPosts = () => api.get<Many>('/newsroom/admin/posts');
export const createNewsroomPost = (input: PostInput) => api.post<One>('/newsroom/posts', input, { timeout: 60000 });
export const updateNewsroomPost = (id: number, input: Partial<PostInput>) => api.put<One>(`/newsroom/posts/${id}`, input, { timeout: 60000 });
export const deleteNewsroomPost = (id: number) => api.delete<{ success: boolean }>(`/newsroom/posts/${id}`);
export const shareNewsroomPost = (id: number) => api.post<One>(`/newsroom/posts/${id}/facebook`, undefined, { timeout: 60000 });
export const getFacebookStatus = () => api.get<{ success: boolean; enabled: boolean }>('/newsroom/facebook-status');

export const postImageSrc = (p: NewsroomPost): string | null => {
  if (p.has_upload) {
    const base = String(api.defaults.baseURL || '/api').replace(/\/$/, '');
    return `${base}/newsroom/posts/${p.id}/image?v=${encodeURIComponent(p.updated_at)}`;
  }
  return p.image_url;
};
