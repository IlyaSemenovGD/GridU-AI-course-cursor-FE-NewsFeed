import { avatarFromSeed } from '../lib/avatar'
import type { Comment, Post, User } from '../types/feed'
import type { ApiComment, ApiPost, ApiUserPublic } from './types'

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}

export function mapApiUser(u: ApiUserPublic): User {
  return {
    id: String(u.id),
    name: u.username,
    handle: u.username,
    avatarUrl: avatarFromSeed(u.username),
  }
}

export function mapApiComment(c: ApiComment): Comment {
  return {
    id: String(c.id),
    user: mapApiUser(c.author),
    text: c.body,
    createdAt: formatWhen(c.created_at),
  }
}

export function mapApiPost(p: ApiPost): Post {
  return {
    id: String(p.id),
    title: p.title,
    user: mapApiUser(p.author),
    content: p.content,
    images: [],
    likes: 0,
    hideLikes: true,
    comments: [],
    createdAt: formatWhen(p.created_at),
    authorId: String(p.author_id),
    categoryLabels: p.categories.map((c) => c.name),
  }
}
