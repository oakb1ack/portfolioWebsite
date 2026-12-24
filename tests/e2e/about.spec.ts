import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const picture = (page: Page) => page.locator('.pendulum-stage canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

/** Horizontal centre of everything drawn below the pin, from -1 (left) to 1 (right). */
const lean = (page: Page) => page.locator('.pendulum-stage canvas').evaluate((canvas: HTMLCanvasElement) => {
  const { width, height } = canvas;
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
  let sum = 0;
  let count = 0;
  for (let index = 3; index < data.length; index += 4) if (data[index] === 255) {
    sum += (index >> 2) % width;
    count++;
  }
  return sum / count / width * 2 - 1;
});

test('the page fits the screen and keeps its links and details', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Currently' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Read my résumé' })).toHaveAttribute('href', '/resume.pdf');
  await expect(page.getByRole('link', { name: 'Say hello' })).toHaveAttribute('href', /^mailto:/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the pendulum swings on its own', async ({ page }) => {
  await page.goto('/about');
  await page.locator('.pendulum-stage').scrollIntoViewIfNeeded();
  await expect.poll(() => lean(page)).toBeGreaterThan(.2);
  await expect.poll(() => lean(page)).toBeLessThan(-.2);
});

test('reduced motion holds the pendulum still until it is dragged or pushed by key', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about');
  const stage = page.locator('.pendulum-stage');
  await stage.scrollIntoViewIfNeeded();
  const before = await picture(page);
  await page.waitForTimeout(300);
  expect(await picture(page)).toBe(before);

  await stage.focus();
  await page.keyboard.press('ArrowLeft');
  expect(await picture(page)).not.toBe(before);

  // It starts to the right of the pin, so carry it over to the left.
  const box = (await stage.boundingBox())!;
  await page.mouse.move(box.x + box.width * .8, box.y + box.height * .7);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .5, box.y + box.height * .9, { steps: 5 });
  await page.mouse.move(box.x + box.width * .2, box.y + box.height * .7, { steps: 5 });
  await page.mouse.up();
  expect(await lean(page)).toBeLessThan(-.2);
});

test('missing canvas support leaves the page readable', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/about');
  await expect(page.locator('.about-intro')).toBeVisible();
  expect(errors).toEqual([]);
});
