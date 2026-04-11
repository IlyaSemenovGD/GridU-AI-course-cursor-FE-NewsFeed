export type ApiUserPublic = {
  id: number
  username: string
  email: string
  created_at?: string
}

export type ApiCategory = {
  id: number
  name: string
  slug: string
  description: string | null
  created_at?: string
}

export type ApiPost = {
  id: number
  title: string
  slug: string
  content: string
  is_published: boolean
  author_id: number
  created_at: string
  updated_at: string
  author: ApiUserPublic
  categories: ApiCategory[]
}

export type ApiComment = {
  id: number
  body: string
  post_id: number
  author_id: number
  created_at: string
  updated_at: string
  author: ApiUserPublic
}

export type ApiPaginationMeta = {
  page: number
  per_page: number
  total: number
  pages: number
}

export type ApiPostListResponse = {
  items: ApiPost[]
  meta: ApiPaginationMeta
}

export type TokenResponse = {
  access_token: string
  refresh_token: string
  user: ApiUserPublic
}
