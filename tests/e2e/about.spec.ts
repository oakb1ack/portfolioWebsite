import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const picture = (page: Page) => page.locator('.artwork-canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

test('the page fits the screen and keeps its links and details', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Currently' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Read my résumé/ })).toHaveAttribute('href', '/resume.pdf');
  await expect(page.getByRole('link', { name: /^Caladan/ })).toHaveAttribute('href', 'https://github.com/oakb1ack/caladan');
  await expect(page.getByRole('link', { name: 'Say hello' })).toHaveAttribute('href', /^mailto:/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the laser is on the first screen, and holds still under reduced motion until it is turned', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about');
  const stage = page.getByRole('button', { name: /photonic crystal laser/ });
  const box = (await stage.boundingBox())!;
  expect(box.y + box.height / 2).toBeLessThan(page.viewportSize()!.height);
  const before = await picture(page);
  await page.waitForTimeout(300);
  expect(await picture(page)).toBe(before);

  await stage.focus();
  await page.keyboard.press('ArrowLeft');
  const turned = await picture(page);
  expect(turned).not.toBe(before);

  await page.mouse.move(box.x + box.width * .4, box.y + box.height * .5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .6, box.y + box.height * .5, { steps: 5 });
  await page.mouse.up();
  expect(await picture(page)).not.toBe(turned);
});

test('the laser gives way to the menu\'s weapon', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?weapon=shield');
  const shield = await picture(page);
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page.locator('#about-name')).toBeFocused();
  expect(await picture(page)).not.toBe(shield);
  await page.getByRole('link', { name: 'Return to menu' }).click();
  await expect(page.locator('.main-menu')).toBeVisible();
  await expect.poll(() => picture(page)).toBe(shield);
});

test('missing canvas support leaves the page readable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/about');
  await expect(page.locator('.about-intro')).toBeVisible();
  expect(errors).toEqual([]);
});
