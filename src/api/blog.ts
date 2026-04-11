import { apiRequest, clearToken, setToken } from './client'
import type {
  ApiCategory,
  ApiComment,
  ApiPost,
  ApiPostListResponse,
  ApiUserPublic,
  TokenResponse,
} from './types'

const USER_KEY = 'blog_user'

export function getStoredUser(): ApiUserPublic | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    return JSON.parse(raw) as ApiUserPublic
  } catch {
    return null
  }
}

export function setStoredUser(user: ApiUserPublic | null): void {
  if (!user) localStorage.removeItem(USER_KEY)
  else localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export async function register(body: {
  username: string
  email: string
  password: string
}): Promise<ApiUserPublic> {
  return apiRequest<ApiUserPublic>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(body),
    skipAuth: true,
  })
}

export async function login(body: { email: string; password: string }): Promise<TokenResponse> {
  const res = await apiRequest<TokenResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
    skipAuth: true,
  })
  setToken(res.access_token)
  setStoredUser(res.user)
  return res
}

export function logout(): void {
  clearToken()
  setStoredUser(null)
}

export async function fetchPosts(params: {
  page?: number
  perPage?: number
  categoryId?: number
  authorId?: number
}): Promise<ApiPostListResponse> {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.perPage) sp.set('per_page', String(params.perPage))
  if (params.categoryId != null) sp.set('category_id', String(params.categoryId))
  if (params.authorId != null) sp.set('author_id', String(params.authorId))
  const q = sp.toString()
  return apiRequest<ApiPostListResponse>(`/api/posts${q ? `?${q}` : ''}`)
}

export async function createPost(body: {
  title: string
  slug: string
  content: string
  is_published?: boolean
  category_ids: number[]
}): Promise<ApiPost> {
  return apiRequest<ApiPost>('/api/posts', {
    method: 'POST',
    body: JSON.stringify({
      ...body,
      is_published: body.is_published ?? true,
    }),
  })
}

export async function updatePost(
  id: number,
  body: Partial<{
    title: string
    slug: string
    content: string
    is_published: boolean
    category_ids: number[]
  }>,
): Promise<ApiPost> {
  return apiRequest<ApiPost>(`/api/posts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function deletePost(id: number): Promise<void> {
  await apiRequest<void>(`/api/posts/${id}`, { method: 'DELETE' })
}

export async function fetchPost(id: number): Promise<ApiPost> {
  return apiRequest<ApiPost>(`/api/posts/${id}`)
}

export async function fetchComments(postId: number): Promise<ApiComment[]> {
  return apiRequest<ApiComment[]>(`/api/posts/${postId}/comments`)
}

export async function createComment(postId: number, body: string): Promise<ApiComment> {
  return apiRequest<ApiComment>(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  return apiRequest<ApiCategory[]>('/api/categories')
}

export async function searchPosts(params: {
  q: string
  categoryId?: number
  page?: number
  perPage?: number
}): Promise<ApiPostListResponse> {
  const sp = new URLSearchParams()
  sp.set('q', params.q)
  if (params.categoryId != null) sp.set('category_id', String(params.categoryId))
  if (params.page) sp.set('page', String(params.page))
  if (params.perPage) sp.set('per_page', String(params.perPage))
  return apiRequest<ApiPostListResponse>(`/api/search?${sp.toString()}`)
}
