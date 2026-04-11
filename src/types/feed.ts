export type User = {
  id: string
  name: string
  handle: string
  avatarUrl: string
}

export type Comment = {
  id: string
  user: User
  text: string
  createdAt: string
  replies?: Comment[]
}

export type Post = {
  id: string
  /** Blog title from API */
  title?: string
  user: User
  content: string
  images: string[]
  likes: number
  /** When true, like button is hidden (backend has no likes). */
  hideLikes?: boolean
  comments: Comment[]
  createdAt: string
  /** Author user id for delete/edit checks */
  authorId?: string
  /** Category names from API */
  categoryLabels?: string[]
}
