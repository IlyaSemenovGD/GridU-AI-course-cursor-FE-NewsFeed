import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  createPost,
  fetchCategories,
  fetchPosts,
  searchPosts,
} from '../../api/blog'
import { mapApiPost, mapApiUser } from '../../api/mappers'
import { ApiRequestError } from '../../api/client'
import type { ApiCategory } from '../../api/types'
import { useAuth } from '../../hooks/useAuth'
import { slugify } from '../../lib/slugify'
import type { Post } from '../../types/feed'
import { AuthPanel } from '../AuthPanel'
import { InfiniteScrollSentinel } from './InfiniteScrollSentinel'
import { PostComposer } from './PostComposer'
import { PostCard } from './PostCard'

const PER_PAGE = 15

export function SocialFeed() {
  const { user, token, logout } = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [categories, setCategories] = useState<ApiCategory[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [composerError, setComposerError] = useState<string | null>(null)

  const [searchQ, setSearchQ] = useState('')
  const [searchActive, setSearchActive] = useState(false)

  const loadCategories = useCallback(async () => {
    try {
      const cats = await fetchCategories()
      setCategories(cats)
    } catch {
      setCategories([])
    }
  }, [])

  const loadFeed = useCallback(
    async (nextPage: number, append: boolean) => {
      setListError(null)
      setLoading(true)
      try {
        const res = await fetchPosts({ page: nextPage, perPage: PER_PAGE })
        const mapped = res.items.map(mapApiPost)
        setTotalPages(res.meta.pages)
        setPage(res.meta.page)
        setPosts((prev) => (append ? [...prev, ...mapped] : mapped))
      } catch (e) {
        setListError(e instanceof ApiRequestError ? e.message : 'Could not load posts.')
        if (!append) setPosts([])
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const runSearch = useCallback(
    async (nextPage: number, append: boolean) => {
      const q = searchQ.trim()
      if (!q) return
      setListError(null)
      setLoading(true)
      try {
        const res = await searchPosts({ q, page: nextPage, perPage: PER_PAGE })
        const mapped = res.items.map(mapApiPost)
        setTotalPages(res.meta.pages)
        setPage(res.meta.page)
        setPosts((prev) => (append ? [...prev, ...mapped] : mapped))
      } catch (e) {
        setListError(e instanceof ApiRequestError ? e.message : 'Search failed.')
        if (!append) setPosts([])
      } finally {
        setLoading(false)
      }
    },
    [searchQ],
  )

  useEffect(() => {
    if (!token) return
    loadCategories()
    setSearchActive(false)
    setSearchQ('')
    loadFeed(1, false)
  }, [token, loadCategories, loadFeed])

  const handleSearchSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault()
      const q = searchQ.trim()
      if (!q) {
        setSearchActive(false)
        loadFeed(1, false)
        return
      }
      setSearchActive(true)
      setPage(1)
      runSearch(1, false)
    },
    [searchQ, loadFeed, runSearch],
  )

  const clearSearch = useCallback(() => {
    setSearchQ('')
    setSearchActive(false)
    loadFeed(1, false)
  }, [loadFeed])

  const handleCreate = useCallback(
    async (payload: { title: string; content: string; category_ids: number[] }) => {
      setComposerError(null)
      const slug = slugify(payload.title)
      if (!slug) {
        setComposerError('Title must contain letters or numbers for the URL slug.')
        return
      }
      try {
        await createPost({
          title: payload.title,
          slug,
          content: payload.content,
          is_published: true,
          category_ids: payload.category_ids,
        })
        if (searchActive) {
          await runSearch(1, false)
        } else {
          await loadFeed(1, false)
        }
      } catch (e) {
        setComposerError(e instanceof ApiRequestError ? e.message : 'Could not publish.')
      }
    },
    [loadFeed, runSearch, searchActive],
  )

  const handleLoadMore = useCallback(() => {
    const next = page + 1
    if (next > totalPages) return
    if (searchActive) {
      void runSearch(next, true)
    } else {
      void loadFeed(next, true)
    }
  }, [page, totalPages, searchActive, runSearch, loadFeed])

  const handleDeleted = useCallback((id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const subtitle = useMemo(() => {
    if (loading && posts.length === 0) return 'Loading…'
    const base = `${posts.length} post${posts.length === 1 ? '' : 's'}`
    if (searchActive) return `${base} (search)`
    return `${base} in view`
  }, [posts.length, loading, searchActive])

  const hasMore = page < totalPages

  if (!token || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-zinc-50 via-white to-violet-50/40 px-4 py-12 dark:from-zinc-950 dark:via-zinc-900 dark:to-violet-950/30">
        <header className="mb-8 text-center">
          <h1 className="bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
            Feed
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Sign in to use the blog API</p>
        </header>
        <AuthPanel />
      </div>
    )
  }

  const currentUser = mapApiUser(user)

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 via-white to-violet-50/40 dark:from-zinc-950 dark:via-zinc-900 dark:to-violet-950/30">
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="mb-8 text-center sm:mb-10 sm:text-left">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
                Feed
              </h1>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto">
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search posts…"
                  className="min-w-0 flex-1 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-full bg-zinc-800 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-200 dark:text-zinc-900"
                >
                  Search
                </button>
              </form>
              {searchActive && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="text-sm text-violet-600 hover:underline dark:text-violet-400"
                >
                  Clear search
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
              >
                Log out ({user.username})
              </button>
            </div>
          </div>
        </header>

        {listError && (
          <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {listError}
          </p>
        )}

        <div className="space-y-5">
          <PostComposer
            currentUser={currentUser}
            categories={categories}
            onSubmit={handleCreate}
            errorMessage={composerError}
          />

          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} onDeleted={handleDeleted} />
            ))}
          </div>

          {!loading && posts.length === 0 && (
            <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">No posts yet.</p>
          )}

          <InfiniteScrollSentinel
            key={`${searchActive ? 's' : 'f'}-${page}`}
            onLoadMore={handleLoadMore}
            hasMore={hasMore}
          />
        </div>
      </div>
    </div>
  )
}
