import { test, expect, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test.describe('Feed shell', () => {
  test('shows title and initial post count', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Feed' })).toBeVisible()
    await expect(page.getByText('3 posts in view')).toBeVisible()
  })
})

test.describe('Seed posts', () => {
  test('renders mock authors and content', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Maya Chen' })).toBeVisible()
    await expect(
      page.getByText(/Shipped dark mode for our dashboard/),
    ).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Alex Novak' })).toBeVisible()
    await expect(page.getByText(/Weekend hike/)).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Dev Collective' }),
    ).toBeVisible()
    await expect(
      page.getByText(/performance budgets next Thursday/),
    ).toBeVisible()
  })

  test('shows post images where provided', async ({ page }) => {
    const maya = page.getByRole('article').filter({ hasText: 'Maya Chen' })
    await expect(maya.locator('img[src*="picsum"]').first()).toBeVisible()
    const alex = page.getByRole('article').filter({ hasText: 'Alex Novak' })
    await expect(alex.locator('img[src*="picsum"]')).toHaveCount(2)
  })
})

test.describe('Post composer', () => {
  test('disables submit when empty and creates a post', async ({ page }) => {
    const composer = page.getByTestId('post-composer')
    const submit = composer.getByRole('button', { name: 'Post' })
    await expect(submit).toBeDisabled()
    await composer.getByPlaceholder(/happening/i).fill('Hello from Playwright')
    await expect(submit).toBeEnabled()
    await submit.click()
    await expect(page.getByText('Hello from Playwright')).toBeVisible()
    await expect(page.getByText('4 posts in view')).toBeVisible()
    await expect(composer.getByPlaceholder(/happening/i)).toHaveValue('')
  })

  test('optional image URL is rendered on new post', async ({ page }) => {
    const composer = page.getByTestId('post-composer')
    await composer.getByPlaceholder(/happening/i).fill('With image')
    await composer
      .getByPlaceholder(/Image URL/i)
      .fill('https://picsum.photos/seed/e2eimg/400/300')
    await composer.getByRole('button', { name: 'Post' }).click()
    const post = page.getByRole('article').filter({ hasText: 'With image' })
    await expect(post.locator('img[src*="picsum"]')).toBeVisible()
  })
})

test.describe('Like', () => {
  test('increments and decrements seeded post likes', async ({ page }) => {
    const maya = page.getByRole('article').filter({ hasText: 'Maya Chen' })
    const like = maya.getByRole('button', { name: /Like, 128 likes/ })
    await like.click()
    await expect(
      maya.getByRole('button', { name: /Like, 129 likes/ }),
    ).toBeVisible()
    await expect(
      maya.getByRole('button', { name: /Like, 129 likes/ }),
    ).toHaveAttribute('aria-pressed', 'true')
    await maya.getByRole('button', { name: /Like, 129 likes/ }).click()
    await expect(
      maya.getByRole('button', { name: /Like, 128 likes/ }),
    ).toBeVisible()
  })

  test('new post with zero likes shows 1 after like', async ({ page }) => {
    const composer = page.getByTestId('post-composer')
    await composer.getByPlaceholder(/happening/i).fill('Zero-like post')
    await composer.getByRole('button', { name: 'Post' }).click()
    const post = page.getByRole('article').filter({ hasText: 'Zero-like post' })
    await post.getByRole('button', { name: /Like, 0 likes/ }).click()
    await expect(
      post.getByRole('button', { name: /Like, 1 likes/ }),
    ).toBeVisible()
  })
})

test.describe('Comments', () => {
  test('shows threaded comments and nested reply', async ({ page }) => {
    const maya = page.getByRole('article').filter({ hasText: 'Maya Chen' })
    await expect(
      maya.getByText('Looks crisp. Did you use OKLCH for the palette?'),
    ).toBeVisible()
    await expect(
      maya.getByText('Yep — much easier to keep ramps consistent.'),
    ).toBeVisible()
  })

  test('toggles comment visibility', async ({ page }) => {
    const maya = page.getByRole('article').filter({ hasText: 'Maya Chen' })
    await maya.getByRole('button', { name: /Hide comment thread/ }).click()
    await expect(
      maya.getByText('Looks crisp. Did you use OKLCH for the palette?'),
    ).toBeHidden()
    await maya.getByRole('button', { name: /Show comment thread/ }).click()
    await expect(
      maya.getByText('Looks crisp. Did you use OKLCH for the palette?'),
    ).toBeVisible()
  })
})

test.describe('Share', () => {
  test('share control is present on posts', async ({ page }) => {
    const first = page.getByRole('article').first()
    await expect(first.getByRole('button', { name: 'Share post' })).toBeVisible()
  })
})

async function postCountInSubtitle(page: Page) {
  const subtitle = page.locator('header').getByText(/posts in view/)
  const text = await subtitle.textContent()
  return Number.parseInt(text?.match(/\d+/)?.[0] ?? '0', 10)
}

test.describe('Infinite scroll', () => {
  test('loads more posts when sentinel is reached', async ({ page }) => {
    await expect(page.getByText('3 posts in view')).toBeVisible()
    const subtitle = page.locator('header').getByText(/posts in view/)
    await page.getByTestId('infinite-scroll-sentinel').scrollIntoViewIfNeeded()
    await expect(page.getByText(/Simulated older post/).first()).toBeVisible({
      timeout: 15_000,
    })
    await expect(async () => {
      const n = await postCountInSubtitle(page)
      expect(n).toBeGreaterThanOrEqual(5)
    }).toPass({ timeout: 15_000 })
    await expect(
      page
        .getByText(
          /Another chunk from infinite scroll — threads and likes stay local/,
        )
        .first(),
    ).toBeVisible()
    await expect(subtitle).not.toHaveText('3 posts in view')
  })

  test('shows scroll-for-more hint before all batches load', async ({ page }) => {
    await expect(page.getByText('Scroll for more')).toBeVisible()
  })
})
