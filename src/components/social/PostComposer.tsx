import { useState, type FormEvent } from 'react'
import type { User } from '../../types/feed'
import type { ApiCategory } from '../../api/types'

type PostComposerProps = {
  currentUser: User
  categories: ApiCategory[]
  onSubmit: (payload: { title: string; content: string; category_ids: number[] }) => Promise<void>
  errorMessage: string | null
}

export function PostComposer({
  currentUser,
  categories,
  onSubmit,
  errorMessage,
}: PostComposerProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [saving, setSaving] = useState(false)

  function toggleCategory(id: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const t = title.trim()
    const c = content.trim()
    if (!t || !c) return
    setSaving(true)
    try {
      await onSubmit({ title: t, content: c, category_ids: [...selected] })
      setTitle('')
      setContent('')
      setSelected(new Set())
    } finally {
      setSaving(false)
    }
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
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-[15px] font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:focus:border-violet-500 dark:focus:bg-zinc-900"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your post…"
            rows={4}
            className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2.5 text-[15px] text-zinc-900 placeholder:text-zinc-400 focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-violet-500 dark:focus:bg-zinc-900"
          />
          {categories.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Categories</legend>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <label
                    key={cat.id}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1 text-sm dark:border-zinc-600"
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(cat.id)}
                      onChange={() => toggleCategory(cat.id)}
                      className="rounded border-zinc-300"
                    />
                    {cat.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {errorMessage && (
            <p className="text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!title.trim() || !content.trim() || saving}
              className="shrink-0 rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
