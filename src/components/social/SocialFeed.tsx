import { useCallback, useMemo, useState } from 'react'
import { initialPosts } from '../../data/mockFeed'
import type { Post, User } from '../../types/feed'
import { InfiniteScrollSentinel } from './InfiniteScrollSentinel'
import { PostComposer } from './PostComposer'
import { PostCard } from './PostCard'

const currentUser: User = {
  id: 'me',
  name: 'You',
  handle: 'you',
  avatarUrl:
    'https://api.dicebear.com/9.x/avataaars/svg?seed=you&backgroundColor=b6e3f4',
}

function makeId() {
  return `post-${crypto.randomUUID()}`
}

function morePostsBatch(batch: number): Post[] {
  const base: User = {
    id: `sim-${batch}`,
    name: 'River Oak',
    handle: 'riveroak',
    avatarUrl: `https://api.dicebear.com/9.x/avataaars/svg?seed=scroll${batch}`,
  }
  return [
    {
      id: makeId(),
      user: base,
      content: `Simulated older post (batch ${batch}). In production this would come from your API cursor.`,
      images: batch % 2 === 0 ? ['https://picsum.photos/seed/scroll' + batch + '/800/450'] : [],
      likes: 12 + batch,
      comments: [],
      createdAt: `${batch} batches ago`,
    },
    {
      id: makeId(),
      user: { ...base, name: 'Nova Kim', handle: 'novak', id: `sim2-${batch}` },
      content: 'Another chunk from infinite scroll — threads and likes stay local for this demo.',
      images: [],
      likes: 5,
      comments: [
        {
          id: `c-sim-${batch}`,
          user: currentUser,
          text: 'Nice placeholder.',
          createdAt: 'just now',
        },
      ],
      createdAt: `${batch} batches ago`,
    },
  ]
}

export function SocialFeed() {
  const [posts, setPosts] = useState<Post[]>(initialPosts)
  const [page, setPage] = useState(1)
  const hasMore = page < 4

  const handleCreate = useCallback((draft: Omit<Post, 'id' | 'createdAt'>) => {
    const newPost: Post = {
      ...draft,
      id: makeId(),
      createdAt: 'now',
    }
    setPosts((prev) => [newPost, ...prev])
  }, [])

  const handleLoadMore = useCallback(() => {
    setPage((p) => {
      const next = p + 1
      setPosts((prev) => [...prev, ...morePostsBatch(next)])
      return next
    })
  }, [])

  const subtitle = useMemo(
    () => `${posts.length} post${posts.length === 1 ? '' : 's'} in view`,
    [posts.length],
  )

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 via-white to-violet-50/40 dark:from-zinc-950 dark:via-zinc-900 dark:to-violet-950/30">
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="mb-8 text-center sm:mb-10 sm:text-left">
          <h1 className="bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Feed
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>
        </header>

        <div className="space-y-5">
          <PostComposer currentUser={currentUser} onCreate={handleCreate} />

          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>

          <InfiniteScrollSentinel
            key={page}
            onLoadMore={handleLoadMore}
            hasMore={hasMore}
          />
        </div>
      </div>
    </div>
  )
}
