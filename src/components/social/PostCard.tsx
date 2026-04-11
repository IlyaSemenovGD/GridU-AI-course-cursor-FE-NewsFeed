import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Comment, Post } from '../../types/feed'
import { createComment, deletePost, fetchComments } from '../../api/blog'
import { mapApiComment } from '../../api/mappers'
import { ApiRequestError } from '../../api/client'
import { useAuth } from '../../hooks/useAuth'
import { CommentThread } from './CommentThread'

function IconHeart({ filled }: { filled?: boolean }) {
  return (
    <svg
      className="size-[1.125rem]"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  )
}

function IconBubble() {
  return (
    <svg className="size-[1.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

function IconShare() {
  return (
    <svg className="size-[1.125rem]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
    </svg>
  )
}

type PostCardProps = {
  post: Post
  onDeleted?: (id: string) => void
}

export function PostCard({ post, onDeleted }: PostCardProps) {
  const { user, token } = useAuth()
  const [likeState, setLikeState] = useState(() => ({
    liked: false,
    count: post.likes,
  }))
  const [showComments, setShowComments] = useState(true)
  const [thread, setThread] = useState<Comment[]>(() => post.comments)
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentError, setCommentError] = useState<string | null>(null)

  const isAuthor = user && post.authorId && String(user.id) === post.authorId

  useEffect(() => {
    if (!showComments || commentsLoaded) return
    let cancelled = false
    void (async () => {
      try {
        setCommentsLoading(true)
        const rows = await fetchComments(Number(post.id))
        if (!cancelled) setThread(rows.map(mapApiComment))
      } catch {
        if (!cancelled) setThread([])
      } finally {
        if (!cancelled) {
          setCommentsLoading(false)
          setCommentsLoaded(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [showComments, post.id, commentsLoaded])

  function toggleLike() {
    setLikeState((prev) => ({
      liked: !prev.liked,
      count: prev.liked ? prev.count - 1 : prev.count + 1,
    }))
  }

  const { liked, count: likeCount } = likeState

  const imageGrid =
    post.images.length === 1
      ? 'grid-cols-1'
      : post.images.length === 2
        ? 'grid-cols-2'
        : 'grid-cols-2 sm:grid-cols-3'

  const handleDelete = useCallback(async () => {
    if (!window.confirm('Delete this post?')) return
    try {
      await deletePost(Number(post.id))
      onDeleted?.(post.id)
    } catch (e) {
      window.alert(e instanceof ApiRequestError ? e.message : 'Delete failed')
    }
  }, [post.id, onDeleted])

  async function handleAddComment(e: FormEvent) {
    e.preventDefault()
    const t = commentDraft.trim()
    if (!t || !token) return
    setCommentError(null)
    try {
      const c = await createComment(Number(post.id), t)
      setThread((prev) => [...prev, mapApiComment(c)])
      setCommentDraft('')
    } catch (err) {
      setCommentError(err instanceof ApiRequestError ? err.message : 'Could not post comment')
    }
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm shadow-zinc-950/5 dark:border-zinc-700/80 dark:bg-zinc-900 dark:shadow-black/20">
      <div className="p-4 sm:p-5">
        <header className="flex gap-3">
          <img
            src={post.user.avatarUrl}
            alt=""
            className="size-12 shrink-0 rounded-full ring-2 ring-zinc-100 dark:ring-zinc-800"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {post.user.name}
              </h2>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                @{post.user.handle}
              </span>
              <span className="text-sm text-zinc-400 dark:text-zinc-500">· {post.createdAt}</span>
            </div>
            {post.title && (
              <h3 className="mt-2 text-lg font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
                {post.title}
              </h3>
            )}
            {post.categoryLabels && post.categoryLabels.length > 0 && (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {post.categoryLabels.join(' · ')}
              </p>
            )}
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200">
              {post.content}
            </p>
          </div>
        </header>

        {post.images.length > 0 && (
          <div className={`mt-4 grid gap-2 ${imageGrid}`}>
            {post.images.map((src, i) => (
              <div
                key={`${post.id}-img-${i}`}
                className="relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800"
              >
                <img src={src} alt="" className="size-full object-cover" loading="lazy" />
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          {!post.hideLikes && (
            <button
              type="button"
              onClick={toggleLike}
              aria-label={`Like, ${likeCount} likes`}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                liked
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-zinc-600 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400'
              }`}
              aria-pressed={liked}
            >
              <IconHeart filled={liked} />
              <span>{likeCount}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-expanded={showComments}
            aria-label={
              showComments ? 'Hide comment thread' : 'Show comment thread'
            }
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <IconBubble />
            <span>{thread.length}</span>
          </button>
          <button
            type="button"
            aria-label="Share post"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <IconShare />
            <span>Share</span>
          </button>
          {isAuthor && (
            <button
              type="button"
              onClick={handleDelete}
              className="ml-auto rounded-full px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Delete
            </button>
          )}
        </div>

        {showComments && (
          <div className="space-y-3">
            {commentsLoading && (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading comments…</p>
            )}
            <CommentThread comments={thread} />
            {token && (
              <form onSubmit={handleAddComment} className="border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <label className="sr-only" htmlFor={`comment-${post.id}`}>
                  Add a comment
                </label>
                <textarea
                  id={`comment-${post.id}`}
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Write a comment…"
                  rows={2}
                  className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100"
                />
                {commentError && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{commentError}</p>
                )}
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  className="mt-2 rounded-full bg-zinc-800 px-4 py-1.5 text-xs font-medium text-white hover:bg-zinc-700 disabled:opacity-40 dark:bg-zinc-200 dark:text-zinc-900 dark:hover:bg-white"
                >
                  Comment
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
