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
  user: User
  content: string
  images: string[]
  likes: number
  comments: Comment[]
  createdAt: string
}
