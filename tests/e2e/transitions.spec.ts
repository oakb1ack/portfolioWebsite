import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

test('chapters reveal, restore keyboard focus, and reverse on return', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  for (const chapter of ['About', 'Experience', 'Blog']) {
    const link = page.getByRole('link', { name: chapter, exact: true });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/${chapter.toLowerCase()}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page.locator('.chapter-wall')).toBeHidden();
    await expect(page.locator('.title-screen')).toHaveAttribute('data-transition-direction', 'forward');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('link', { name: 'Return to menu' }).click();
    await expect(page.getByRole('link', { name: chapter, exact: true })).toBeFocused();
    await expect(page.locator('.title-screen')).toHaveAttribute('data-transition-direction', 'backward');
  }
  expect(errors).toEqual([]);
});

test('reduced motion skips the wall and keeps navigation accessible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => {
    const wall = document.querySelector('.chapter-wall')!;
    new MutationObserver(() => {
      if (getComputedStyle(wall).visibility === 'visible') document.documentElement.dataset.wallShown = 'true';
    }).observe(wall, { attributes: true });
  });
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toBeFocused();
  await expect(page.locator('.chapter-wall')).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-wall-shown');
  await page.goBack();
  await expect(page.getByRole('link', { name: 'Experience', exact: true })).toBeFocused();
});

test('rapid browser history changes settle on the latest destination', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await page.goBack();
  await page.goForward();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('#about-name')).toBeFocused();
  await expect(page.locator('.chapter-wall')).toBeHidden();
  await expect(page.locator('.title-screen')).not.toHaveAttribute('inert');
});

test('changing motion preference during a transition finishes navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toBeFocused();
  await expect(page.locator('.chapter-wall')).toBeHidden();
  await page.getByRole('link', { name: 'Return to menu' }).click();
  await expect(page.getByRole('link', { name: 'Experience', exact: true })).toBeFocused();
});

// Share of the wall that is opaque, from 0 to 1.
const coverage = (page: Page) => page.locator('.chapter-wall').evaluate((canvas: HTMLCanvasElement) => {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  let opaque = 0;
  for (let index = 3; index < data.length; index += 4) if (data[index] === 255) opaque++;
  return opaque / (data.length / 4);
});

/** Freeze time once the page is ready, so a test can step through the wall. */
async function openPaused(page: Page) {
  await page.clock.install();
  await page.goto('/');
  await page.clock.pauseAt(Date.now() + 60_000);
}

test('the wall hides the page while it is swapped, then clears', async ({ page }) => {
  await openPaused(page);
  const wall = page.locator('.chapter-wall');
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(wall).toHaveAttribute('data-phase', 'covering');
  await expect(page.locator('.main-menu')).toBeAttached();
  await page.clock.runFor(120);
  expect(await coverage(page)).toBeGreaterThan(0);
  expect(await coverage(page)).toBeLessThan(1);
  await page.clock.runFor(200);
  await expect(wall).toHaveAttribute('data-phase', 'covered');
  await expect(page.locator('#about-name')).toBeAttached();
  expect(await coverage(page)).toBeGreaterThan(.99);
  await page.clock.runFor(1500);
  await expect(wall).toBeHidden();
  await expect(page.locator('#about-name')).toBeFocused();
});

test('Escape skips the transition and leaves the destination usable', async ({ page }) => {
  await openPaused(page);
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  await expect(page.locator('.chapter-wall')).toHaveAttribute('data-phase', 'covering');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/experience$/);
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toBeFocused();
  await expect(page.locator('.chapter-wall')).toBeHidden();
  await page.getByRole('link', { name: 'Return to menu' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: 'Experience', exact: true })).toBeFocused();
});

test('history navigation continues from a partly built wall', async ({ page }) => {
  await openPaused(page);
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await page.clock.runFor(140);
  const before = await coverage(page);
  expect(before).toBeGreaterThan(.05);
  expect(before).toBeLessThan(.95);
  await page.goBack();
  await expect(page.locator('.chapter-wall')).toHaveAttribute('data-direction', 'backward');
  expect(await coverage(page)).toBeGreaterThanOrEqual(before - .01);
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu-item[href="/about"]')).toBeFocused();
  await expect(page.locator('.chapter-wall')).toBeHidden();
});

test('navigation still works when the wall cannot be drawn', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
      return this.classList.contains('chapter-wall') ? null : Reflect.apply(original, this, args);
    } as typeof original;
  });
  await page.getByRole('link', { name: 'Blog', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Blog', exact: true })).toBeFocused();
  await expect(page.locator('.chapter-wall')).toBeHidden();
});
