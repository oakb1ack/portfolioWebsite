import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

const stageOf = (page: Page) => page.locator('.weapon-stage');

/** The current contents of the canvas. */
const picture = (canvas: Locator) => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());

/** An uncovered point on the stage, since the menu sits in front of it on phones. */
async function openPoint(page: Page) {
  const point = await stageOf(page).evaluate(element => {
    const box = element.getBoundingClientRect();
    for (let y = box.top + 20; y < Math.min(innerHeight, box.bottom) - 20; y += 10)
      for (let x = box.left + 20; x < box.right - 120; x += 10)
        if ([0, 40, 80].every(offset => document.elementFromPoint(x + offset, y) === element)) return { x, y };
    return null;
  });
  expect(point).not.toBeNull();
  return point!;
}

test('the cavern stays mounted across navigation and the weapon waits on the menu', async ({ page, isMobile }) => {
  const requestedArt: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/art/')) requestedArt.push(request.url());
  });
  await page.goto('/');
  const canvas = page.locator('.artwork-background canvas');
  await expect(canvas).toHaveCount(1);
  await canvas.evaluate(element => element.setAttribute('data-original-node', 'true'));
  await expect(page.locator('.artwork-credit')).toContainText('Supergiant Games');
  for (const chapter of ['About', 'Experience', 'Blog']) {
    await page.getByRole('link', { name: chapter, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(canvas).toHaveAttribute('data-original-node', 'true');
    // About shows its own laser there instead, and wide screens show a model on Experience.
    await expect(page.getByRole('button', { name: /photonic crystal laser/ })).toHaveCount(chapter === 'About' ? 1 : 0);
    await expect(stageOf(page)).toHaveCount(chapter === 'About' || (chapter === 'Experience' && !isMobile) ? 1 : 0);
    await page.getByRole('link', { name: 'Return to menu' }).click();
    await expect(stageOf(page)).toHaveCount(1);
  }
  await expect(page.locator('.menu')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Blog', exact: true })).toBeFocused();
  expect(requestedArt).toHaveLength(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the menu, weapon and caption fit within the screen', async ({ page }) => {
  await page.goto('/');
  // The screen clips its overflow, so check each part rather than the page width.
  for (const selector of ['.title-lockup', '.menu', '.weapon-stage', '.artwork-controls', '.screen-footer']) {
    const box = (await page.locator(selector).boundingBox())!;
    expect(box.x, selector).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, selector).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test('the scene animates by default', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('.artwork-background canvas');
  const before = await picture(canvas);
  await expect.poll(async () => await picture(canvas) !== before).toBe(true);
});

test('reduced motion holds the weapon still until it is dragged or turned by key', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const canvas = page.locator('.artwork-background canvas');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const resting = await picture(canvas);
  await page.waitForTimeout(300);
  expect(await picture(canvas)).toBe(resting);

  const { x, y } = await openPoint(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 80, y, { steps: 5 });
  await page.mouse.up();
  const dragged = await picture(canvas);
  expect(dragged).not.toBe(resting);

  await stageOf(page).focus();
  await page.keyboard.press('ArrowRight');
  const turned = await picture(canvas);
  expect(turned).not.toBe(dragged);
  await page.waitForTimeout(300);
  expect(await picture(canvas)).toBe(turned);
});

test('missing canvas support does not block the portfolio', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/');
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toBeFocused();
  await page.getByRole('link', { name: 'Return to menu' }).click();
  await expect(page.getByRole('link', { name: 'Experience', exact: true })).toBeFocused();
});

test('every reload brings a different weapon, which then stays between pages', async ({ page }) => {
  const name = page.locator('.artwork-location');
  await page.goto('/');
  let previous = await name.textContent();
  for (let visit = 0; visit < 6; visit++) {
    await page.reload();
    await expect(name).not.toHaveText(previous!);
    previous = await name.textContent();
  }
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await page.getByRole('link', { name: 'Return to menu' }).click();
  await expect(name).toHaveText(previous!);
});

for (const [id, name] of [['spear', 'Varatha'], ['axe', 'Zorephet'], ['torches', 'Ygnium'], ['shield', 'Aegis'], ['bow', 'Coronacht']]) {
  test(`the ${id} is drawn, named and can strike`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`/?weapon=${id}`);
    await expect(page.locator('.artwork-location')).toHaveText(name);
    await expect(stageOf(page)).toHaveAccessibleName(new RegExp(`^${name}, the `));
    // Only the weapon is bright enough to count; the cavern behind it is dim.
    const brightPixels = await page.locator('.artwork-background canvas').evaluate((element: HTMLCanvasElement) => {
      const { data } = element.getContext('2d')!.getImageData(0, 0, element.width, element.height);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i + 2] > 180) count++;
      return count;
    });
    expect(brightPixels).toBeGreaterThan(300);
    await stageOf(page).press('Enter');
    await page.waitForTimeout(600);
    expect(errors).toEqual([]);
  });
}
