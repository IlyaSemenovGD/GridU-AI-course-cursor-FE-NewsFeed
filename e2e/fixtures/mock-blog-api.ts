import type { Page, Route } from '@playwright/test'

/** Browser sends OPTIONS preflight for cross-origin JSON + Authorization. */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
}

function isBlogApiUrl(url: URL): boolean {
  if (!url.pathname.startsWith('/api')) return false
  const h = url.hostname
  const okHost = h === '127.0.0.1' || h === 'localhost' || h === '[::1]'
  return okHost && url.port === '5000'
}

type ApiUserPublic = {
  id: number
  username: string
  email: string
  created_at?: string
}

type ApiCategory = {
  id: number
  name: string
  slug: string
  description: string | null
  created_at?: string
}

type ApiPost = {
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

type ApiComment = {
  id: number
  body: string
  post_id: number
  author_id: number
  created_at: string
  updated_at: string
  author: ApiUserPublic
}

function user(id: number, username: string): ApiUserPublic {
  return {
    id,
    username,
    email: `${username}@e2e.test`,
    created_at: '2026-01-01T00:00:00.000Z',
  }
}

function makePost(
  id: number,
  author: ApiUserPublic,
  title: string,
  content: string,
  categories: ApiCategory[] = [],
): ApiPost {
  const now = new Date().toISOString()
  return {
    id,
    title,
    slug: `slug-${id}`,
    content,
    is_published: true,
    author_id: author.id,
    created_at: now,
    updated_at: now,
    author,
    categories,
  }
}

function makeComment(id: number, postId: number, author: ApiUserPublic, body: string): ApiComment {
  const now = new Date().toISOString()
  return {
    id,
    body,
    post_id: postId,
    author_id: author.id,
    created_at: now,
    updated_at: now,
    author,
  }
}

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
    headers: CORS_HEADERS,
  })
}

export type MockBlogApiOptions = {
  userId?: number
  /** When set, GET /api/categories returns these (composer shows checkboxes). */
  categories?: ApiCategory[]
  /**
   * When true, GET /api/posts serves two pages with one post each
   * (meta.pages=2) so infinite scroll loads the second post.
   */
  infiniteScrollTwoPages?: boolean
}

/**
 * Intercepts requests to the default API origin so E2E tests do not need Flask.
 */
export async function installBlogApiMock(page: Page, options: MockBlogApiOptions = {}) {
  const self = user(options.userId ?? 1, 'e2euser')
  const other = user(99, 'otherauthor')

  const categories: ApiCategory[] = options.categories ?? []

  let posts: ApiPost[] = [
    makePost(1, self, 'Mock post A', 'Content alpha', categories),
    makePost(2, other, 'Other author post', 'Content beta', categories),
  ]
  let nextPostId = 3

  const comments: Record<number, ApiComment[]> = {
    1: [makeComment(1, 1, other, 'Existing thread reply')],
  }
  let nextCommentId = 2

  const pInfinite1 = makePost(101, self, 'Page one post', 'First page body', categories)
  const pInfinite2 = makePost(102, self, 'Page two post', 'Second page body', categories)

  await page.route(isBlogApiUrl, async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const method = req.method()
      const path = url.pathname

      try {
        if (method === 'OPTIONS') {
          return route.fulfill({ status: 204, headers: CORS_HEADERS })
        }

        if (method === 'POST' && path === '/api/auth/login') {
          const body = (await req.postDataJSON()) as { email?: string }
          if (!body?.email) {
            return json(route, { error: 'Bad request' }, 400)
          }
          return json(route, {
            access_token: 'mock-access-token',
            refresh_token: 'mock-refresh-token',
            user: self,
          })
        }

        if (method === 'POST' && path === '/api/auth/register') {
          return json(route, { id: self.id, username: self.username, email: self.email })
        }

        if (method === 'GET' && path === '/api/categories') {
          return json(route, categories)
        }

        if (method === 'GET' && path === '/api/posts') {
          const pageNum = Number(url.searchParams.get('page') || '1')
          const perPage = Number(url.searchParams.get('per_page') || '15')

          if (options.infiniteScrollTwoPages) {
            const items = pageNum === 1 ? [pInfinite1] : [pInfinite2]
            return json(route, {
              items,
              meta: {
                page: pageNum,
                per_page: perPage,
                total: 2,
                pages: 2,
              },
            })
          }

          const total = posts.length
          const pages = Math.max(1, Math.ceil(total / perPage))
          const start = (pageNum - 1) * perPage
          const items = posts.slice(start, start + perPage)
          return json(route, {
            items,
            meta: {
              page: pageNum,
              per_page: perPage,
              total,
              pages,
            },
          })
        }

        if (method === 'POST' && path === '/api/posts') {
          const body = (await req.postDataJSON()) as {
            title: string
            slug: string
            content: string
            category_ids?: number[]
          }
          const cats =
            body.category_ids?.length && categories.length
              ? categories.filter((c) => body.category_ids!.includes(c.id))
              : []
          const p = makePost(nextPostId, self, body.title, body.content, cats)
          nextPostId += 1
          posts = [p, ...posts]
          return json(route, p, 201)
        }

        const postIdMatch = path.match(/^\/api\/posts\/(\d+)$/)
        if (postIdMatch && method === 'DELETE') {
          const id = Number(postIdMatch[1])
          posts = posts.filter((p) => p.id !== id)
          return route.fulfill({ status: 204, body: '', headers: CORS_HEADERS })
        }

        if (method === 'GET' && path === '/api/search') {
          const q = (url.searchParams.get('q') || '').trim().toLowerCase()
          const pageNum = Number(url.searchParams.get('page') || '1')
          const perPage = Number(url.searchParams.get('per_page') || '15')
          const pool = options.infiniteScrollTwoPages ? [pInfinite1, pInfinite2] : posts
          const filtered = pool.filter(
            (p) =>
              p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q),
          )
          const total = filtered.length
          const pages = Math.max(1, Math.ceil(total / perPage))
          const start = (pageNum - 1) * perPage
          const items = filtered.slice(start, start + perPage)
          return json(route, {
            items,
            meta: {
              page: pageNum,
              per_page: perPage,
              total,
              pages,
            },
          })
        }

        const commentsMatch = path.match(/^\/api\/posts\/(\d+)\/comments$/)
        if (commentsMatch) {
          const postId = Number(commentsMatch[1])
          if (method === 'GET') {
            return json(route, comments[postId] ?? [])
          }
          if (method === 'POST') {
            const body = (await req.postDataJSON()) as { body: string }
            const row = makeComment(nextCommentId, postId, self, body.body)
            nextCommentId += 1
            if (!comments[postId]) comments[postId] = []
            comments[postId].push(row)
            return json(route, row, 201)
          }
        }

        return json(route, { error: 'Not found in mock' }, 404)
      } catch {
        return json(route, { error: 'Mock handler error' }, 500)
      }
    },
  )
}
