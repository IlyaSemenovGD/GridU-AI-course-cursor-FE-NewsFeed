import { useState, type FormEvent } from 'react'
import type { Post, User } from '../../types/feed'

type PostComposerProps = {
  currentUser: User
  onCreate: (post: Omit<Post, 'id' | 'createdAt'>) => void
}

export function PostComposer({ currentUser, onCreate }: PostComposerProps) {
  const [text, setText] = useState('')
  const [imageUrl, setImageUrl] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return

    const images = imageUrl.trim() ? [imageUrl.trim()] : []
    onCreate({
      user: currentUser,
      content: trimmed,
      images,
      likes: 0,
      comments: [],
    })
    setText('')
    setImageUrl('')
  }

  return (
    <form
      data-testid="post-composer"
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-950/5 dark:border-zinc-700/80 dark:bg-zinc-900 dark:shadow-black/20"
    >
      <div className="flex gap-3">
        <img
          src={currentUser.avatarUrl}
          alt=""
          className="size-11 shrink-0 rounded-full ring-2 ring-white dark:ring-zinc-800"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What’s happening?"
            rows={3}
            className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2.5 text-[15px] text-zinc-900 placeholder:text-zinc-400 focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-violet-500 dark:focus:bg-zinc-900"
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Image URL (optional)"
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-violet-500 dark:focus:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="shrink-0 rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
