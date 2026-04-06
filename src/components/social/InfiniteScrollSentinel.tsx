import { useEffect, useRef, useState } from 'react'

type InfiniteScrollSentinelProps = {
  onLoadMore: () => void
  hasMore: boolean
}

export function InfiniteScrollSentinel({ onLoadMore, hasMore }: InfiniteScrollSentinelProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(false)
  const cooldown = useRef(false)

  useEffect(() => {
    if (!hasMore) return
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (!entry?.isIntersecting || cooldown.current) return
        cooldown.current = true
        setLoading(true)
        onLoadMore()
        window.setTimeout(() => {
          setLoading(false)
          cooldown.current = false
        }, 700)
      },
      { rootMargin: '120px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, onLoadMore])

  if (!hasMore) {
    return (
      <p
        data-testid="infinite-scroll-done"
        className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400"
      >
        You’re all caught up.
      </p>
    )
  }

  return (
    <div ref={ref} data-testid="infinite-scroll-sentinel" className="py-8" aria-busy={loading}>
      <div className="mx-auto flex max-w-sm flex-col items-center gap-3">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="size-2 animate-pulse rounded-full bg-violet-400/80"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
        <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          {loading ? 'Loading more posts…' : 'Scroll for more'}
        </p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
          <div
            className={`h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500 ${
              loading ? 'w-4/5' : 'w-1/3'
            }`}
          />
        </div>
      </div>
    </div>
  )
}
