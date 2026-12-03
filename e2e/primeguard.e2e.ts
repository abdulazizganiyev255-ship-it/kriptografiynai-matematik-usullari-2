import { expect, test } from '@playwright/test'

test.describe('PrimeGuard V3.3 E2E & Accessibility', () => {
  test('starts with empty input, validates 561 prefilter, stale edits, and educational trace', async ({
    page,
  }) => {
    await page.goto('/')

    const input = page.getByLabel('Tekshiriladigan natural son (n)')
    await expect(input).toHaveValue('')

    // Educational mode available before running any check
    await expect(page.getByText('O‘quv rejimi (deterministik misol)')).toBeVisible()
    await expect(page.locator('.residue-node').first()).toBeVisible()

    // Submit 561 and verify exact small-prime prefilter mathematical evidence
    await input.fill('561')
    await page.getByRole('button', { name: 'Sonni tekshirish' }).click()
    await expect(page.getByText('Aniq murakkab son')).toBeVisible()
    await expect(page.getByText('561 = 3 × 187')).toBeVisible()

    // Edit input after check and confirm stale warning preserves snapshot
    await input.fill('563')
    await expect(page.getByText('Oldingi hisoblangan natija')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Joriy qiymatni tekshirish' })).toBeVisible()

    // Re-check 563 and explore Miller-Rabin squaring residue chain
    await page.getByRole('button', { name: 'Joriy qiymatni tekshirish' }).click()
    await expect(page.getByText('Aniq tub son')).toBeVisible()

    // Switch contextual detail tabs
    await page.getByRole('tab', { name: 'Algoritmlar' }).click()
    await expect(page.getByText('Algoritmlar bo‘yicha natijalar')).toBeVisible()
    await page.getByRole('tab', { name: 'Nazariy ehtimollik' }).click()
    await expect(page.getByText('Nazariy xatolik chegaralari')).toBeVisible()
  })

  test('supports mobile navigation drawer focus trap, Escape close, and focus restoration', async ({
    page,
    viewport,
  }) => {
    test.skip(!viewport || viewport.width > 820, 'Mobile drawer applies below 820px')

    await page.goto('/')
    const menuBtn = page.getByRole('button', { name: 'Menyuni ochish' })
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'false')

    await menuBtn.click()
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'true')
    const closeBtn = page.getByRole('button', { name: 'Menyuni yopish' })
    await expect(closeBtn).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(menuBtn).toBeFocused()
  })

  test('executes benchmark and exposes reproducible evidence and raw CSV/JSON exports', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Algoritmlarni taqqoslash' }).click()
    await page.getByLabel('Takrorlash (3–12)').fill('3')
    await page.getByRole('button', { name: 'Tezlikni tekshirish' }).click()

    await expect(page.getByText('To‘liq statistik natijalar')).toBeVisible({ timeout: 25_000 })
    await expect(page.getByRole('button', { name: 'Umumiy CSV' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Xom o‘lchovlar CSV' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ilmiy hisobot JSON' })).toBeVisible()
  })
})
