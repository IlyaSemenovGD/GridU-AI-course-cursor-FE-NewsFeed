import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test.describe('Feed shell (API-integrated UI)', () => {
  test('shows Feed title and auth when not logged in', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Feed' })).toBeVisible()
    await expect(page.getByText(/Connect to the blog API/i)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Log in' }).first()).toBeVisible()
  })

  test('auth panel has register mode', async ({ page }) => {
    await page.getByRole('button', { name: 'Register' }).click()
    await expect(page.getByLabel('Username')).toBeVisible()
    await expect(page.getByRole('button', { name: /Register & log in/i })).toBeVisible()
  })
})
