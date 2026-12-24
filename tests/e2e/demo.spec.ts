import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** A fixed day, so the sample wallet's credits and deadlines are always the same. */
const TODAY = new Date('2026-06-24T12:00:00-04:00')

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(TODAY)
})

async function openDemo(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Open the demo' }).first().click()
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('to use by June 30')
}

const total = async (page: Page) => Number((await page.getByRole('heading', { level: 1 }).innerText()).match(/\$([\d,.]+)/)![1].replace(',', ''))

test('marking a credit used lowers the total, survives a reload and can be undone', async ({ page }) => {
  await openDemo(page)
  const before = await total(page)
  await page.getByRole('button', { name: /^Mark used: Amex Gold Resy credit/ }).click()
  await expect(page.getByText(/Logged \$\d+ of Resy credit/)).toBeVisible()
  const after = await total(page)
  expect(after).toBeLessThan(before)

  await page.getByRole('button', { name: 'Undo' }).click()
  expect(await total(page)).toBe(before)

  await page.getByRole('button', { name: /^Mark used: Amex Gold Resy credit/ }).click()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(`$${after}`)
})

test('logging part of a credit checks the amount', async ({ page }) => {
  await openDemo(page)
  await page.goto('/benefits')
  await page.getByRole('button', { name: /^Uber Cash/ }).click()
  const amount = page.getByLabel('Amount ($)')
  await amount.fill('25')
  await page.getByRole('button', { name: 'Log it' }).click()
  await expect(page.getByText('Only $10 is left this period.')).toBeVisible()
  await amount.fill('4.50')
  await page.getByRole('button', { name: 'Log it' }).click()
  await expect(page.getByRole('button', { name: /^Uber Cash.*\$5\.50 ?of \$10/s })).toBeVisible()
})

test('adding a card brings in its credits, and removing it can be undone', async ({ page }) => {
  await openDemo(page)
  await page.goto('/cards')
  await page.getByRole('button', { name: 'Add a card' }).click()
  await page.getByLabel('Search cards').fill('amex plat')
  await page.getByRole('button', { name: 'Add American Express Platinum Card' }).click()
  await expect(page.getByRole('heading', { name: 'American Express Platinum Card' })).toBeVisible()

  await page.getByRole('button', { name: 'Remove Amex Platinum' }).click()
  await expect(page.getByRole('heading', { name: 'American Express Platinum Card' })).toBeHidden()
  await page.getByRole('button', { name: 'Undo' }).click()

  await page.goto('/benefits')
  await expect(page.getByRole('heading', { name: 'Amex Platinum' })).toBeVisible()
})

test('the advisor weighs an expiring credit against a higher rate', async ({ page }) => {
  await openDemo(page)
  await page.goto('/advisor')
  const best = page.getByRole('region', { name: 'Best card' })
  await page.getByLabel('What are you buying?').fill('Weekly groceries')
  await expect(best).toContainText('Use Blue Cash Preferred')
  await page.getByLabel('What are you buying?').fill('Tickets on StubHub')
  await expect(best).toContainText('Use Sapphire Reserve')
  await expect(best).toContainText('from your StubHub credit')
})

test('pasted offer text becomes a tracked credit', async ({ page }) => {
  await openDemo(page)
  await page.goto('/parser')
  await page.getByLabel('Offer wording').fill('Spend $100 or more at Whole Foods Market, get $20 back. Offer expires July 2, 2026. Add this offer to your card.')
  await page.getByRole('button', { name: 'Read it' }).click()
  await expect(page.getByLabel('Name')).toHaveValue('Whole Foods Market credit')
  await expect(page.getByLabel('Amount ($)')).toHaveValue('20')
  await expect(page.getByLabel('Last day')).toHaveValue('2026-07-02')
  await page.getByRole('button', { name: 'Save credit' }).click()
  await expect(page).toHaveURL('/benefits')
  await expect(page.getByRole('button', { name: /^Whole Foods Market credit.*8 days left/s })).toBeVisible()
})

test('deadlines export as a calendar file', async ({ page }) => {
  await openDemo(page)
  await page.goto('/reminders')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Add to calendar' }).click()
  expect((await download).suggestedFilename()).toBe('card-credits.ics')
})

test('the timeline works from the keyboard', async ({ page }) => {
  await openDemo(page)
  const chart = page.getByRole('group', { name: /Credits by month/ })
  await chart.locator('[tabindex="0"]').focus()
  const first = await page.locator(':focus').getAttribute('aria-label')
  await page.keyboard.press('ArrowUp')
  const second = await page.locator(':focus').getAttribute('aria-label')
  expect(second).not.toBe(first)
  await expect(page.locator(':focus')).toHaveAttribute('aria-pressed', 'true')
})

test('starting over and leaving the demo', async ({ page }) => {
  await openDemo(page)
  const before = await total(page)
  await page.getByRole('button', { name: /^Mark used: Amex Gold Resy credit/ }).click()
  await page.getByRole('button', { name: 'Start over' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(`$${before}`)
  await page.getByRole('link', { name: 'Leave demo' }).click()
  await expect(page).toHaveURL('/')
})

test.describe('before any script runs', () => {
  test.use({ javaScriptEnabled: false })

  test('the landing page already shows the timeline and a card pick', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/\$\d+ to use by/)).toBeVisible()
    await expect(page.getByText('Uber Cash').first()).toBeVisible()
    await expect(page.getByText(/^Use (Amex|Sapphire|Blue|Freedom)/)).toBeVisible()
  })
})

test.describe('without the service worker', () => {
  // Playwright can't block requests the service worker makes.
  test.use({ serviceWorkers: 'block' })

  test('“Try again” recovers when a page’s script fails to download', async ({ page, request }) => {
    let broken = true
    let blocked = 0
    await page.route('**/_next/static/**/*.js', async route => {
      if (!broken) return route.continue()
      const source = await (await request.get(route.request().url())).text()
      if (!source.includes('where it stands this period')) return route.continue()
      blocked++
      return route.abort()
    })
    await openDemo(page)
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Credits' }).click()
    await expect(page.getByRole('heading', { name: 'This page didn’t load' })).toBeVisible()
    expect(blocked).toBeGreaterThan(0)
    broken = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('heading', { name: 'Credits', level: 1 })).toBeVisible()
  })
})

test('with accounts off, the site doesn’t advertise a plan', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Pricing' })).toHaveCount(0)
  await page.goto('/pricing')
  await expect(page.getByRole('heading', { name: 'The demo is free' })).toBeVisible()
  await expect(page.getByText('$1.99')).toHaveCount(0)
})

for (const path of ['/', '/dashboard', '/benefits', '/reminders', '/advisor', '/cards', '/parser', '/account', '/pricing', '/login', '/privacy', '/terms']) {
  test(`${path} is accessible, fits the screen and logs no errors`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', e => errors.push(e.message))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
    expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    expect(errors).toEqual([])
  })
}
