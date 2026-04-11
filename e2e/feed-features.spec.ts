import { expect, test, type Page } from '@playwright/test'

import { installBlogApiMock } from './fixtures/mock-blog-api'

async function gotoLoggedIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Email').fill('e2e@test.com')
  await page.getByLabel('Password').fill('password123456')
  await page.locator('form').getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByTestId('post-composer')).toBeVisible()
}

test.describe('Feed features (mock API)', () => {
  test('composer, post cards, comments, search, delete, log out', async ({ page }) => {
    await installBlogApiMock(page)
    await gotoLoggedIn(page)

    await expect(page.getByRole('heading', { name: 'Feed' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Mock post A' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Other author post' })).toBeVisible()
    await expect(page.getByText('Content alpha')).toBeVisible()

    await expect(page.getByText('Existing thread reply')).toBeVisible()

    const firstCard = page.getByRole('article').first()
    await firstCard.getByPlaceholder('Write a comment…').fill('E2E comment body')
    const commentPost = page.waitForResponse(
      (res) =>
        res.url().includes('/comments') &&
        res.request().method() === 'POST' &&
        res.status() === 201,
    )
    await firstCard.locator('form').getByRole('button', { name: 'Comment' }).click()
    await commentPost
    await expect(firstCard.getByText('E2E comment body')).toBeVisible()

    await page.getByPlaceholder('Search posts…').fill('alpha')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page.getByText('(search)')).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Mock post A' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: 'Other author post' })).toBeHidden()

    await page.getByRole('button', { name: 'Clear search' }).click()
    await expect(page.getByText('(search)')).toBeHidden()
    await expect(page.getByRole('heading', { level: 3, name: 'Other author post' })).toBeVisible()

    await page.getByPlaceholder('Title').fill('Published via E2E')
    await page.getByPlaceholder('Write your post…').fill('Composer body text')
    await page.getByRole('button', { name: 'Publish' }).click()
    await expect(page.getByRole('heading', { level: 3, name: 'Published via E2E' })).toBeVisible()

    const mockPostCard = page.locator('article').filter({
      has: page.getByRole('heading', { level: 3, name: 'Mock post A' }),
    })
    page.once('dialog', (d) => d.accept())
    await mockPostCard.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByRole('heading', { level: 3, name: 'Mock post A' })).toBeHidden()

    await page.getByRole('button', { name: /Log out/i }).click()
    await expect(page.getByRole('heading', { name: 'Feed' })).toBeVisible()
    await expect(page.getByTestId('post-composer')).toBeHidden()
    await expect(page.getByText(/Connect to the blog API/i)).toBeVisible()
  })

  test('composer shows category checkboxes when API returns categories', async ({ page }) => {
    await installBlogApiMock(page, {
      categories: [{ id: 1, name: 'Tech', slug: 'tech', description: null }],
    })
    await gotoLoggedIn(page)
    await expect(page.getByText('Categories')).toBeVisible()
    await page.getByRole('checkbox', { name: 'Tech' }).check()
    await page.getByPlaceholder('Title').fill('Cat post')
    await page.getByPlaceholder('Write your post…').fill('With category')
    await page.getByRole('button', { name: 'Publish' }).click()
    const catArticle = page.locator('article').filter({
      has: page.getByRole('heading', { level: 3, name: 'Cat post' }),
    })
    await expect(catArticle.getByText('Tech', { exact: true })).toBeVisible()
  })

  test('infinite scroll loads the next page', async ({ page }) => {
    await installBlogApiMock(page, { infiniteScrollTwoPages: true })
    await gotoLoggedIn(page)

    await expect(page.getByRole('heading', { level: 3, name: 'Page one post' })).toBeVisible()
    const done = page.getByTestId('infinite-scroll-done')
    // IntersectionObserver may load page 2 as soon as the sentinel mounts; avoid scrolling a locator that re-renders.
    await expect(page.getByRole('heading', { level: 3, name: 'Page two post' })).toBeVisible({
      timeout: 15_000,
    })
    await expect(done).toBeVisible({ timeout: 15_000 })
    await expect(done).toHaveText(/caught up/i)
  })
})
