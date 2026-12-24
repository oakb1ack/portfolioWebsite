import { expect, test } from '@playwright/test';

test('the record groups every role by organization and fits the screen', async ({ page }) => {
  await page.goto('/experience');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Experience');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Work & research', 'Leadership']);
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['IBM', 'UTA', 'HackUTA', 'ACM']);
  await expect(page.getByRole('article', { name: 'UTA', exact: true }).getByRole('heading', { level: 4 })).toHaveCount(2);
  await expect(page.getByRole('link', { name: /Read my résumé/ })).toHaveAttribute('href', '/resume.pdf');
  // The screen clips its overflow, so check the parts rather than the page width.
  for (const part of await page.locator('.title-emblem, .experience-role, .experience-organization > header').all()) {
    const box = (await part.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test('the way back stays in view on wide screens while the record scrolls', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The opening scrolls away on small screens.');
  await page.goto('/experience');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  await expect(page.getByRole('link', { name: 'Return to menu' })).toBeInViewport({ ratio: 1 });
  // The footer shares the record's column without covering its last lines.
  const record = (await page.locator('.experience-tools').last().boundingBox())!;
  const footer = (await page.locator('.screen-footer').boundingBox())!;
  expect(footer.y).toBeGreaterThan(record.y + record.height);
  expect(Math.abs(footer.x - record.x)).toBeLessThan(2);
});

test('a model of the role being read stands beside the record on wide screens', async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/experience');
  const name = page.locator('.experience-model .artwork-location');
  if (isMobile) {
    await expect(name).toHaveCount(0);
    return;
  }
  const picture = () => page.locator('.artwork-canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect(name).toHaveText('Server rack');
  const rack = await picture();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(name).toHaveText('Binary tree');
  await expect.poll(picture).not.toBe(rack);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(name).toHaveText('Server rack');
  await expect.poll(picture).toBe(rack);

  await page.locator('.experience-role').nth(2).hover();
  await expect(name).toHaveText('Bacteriophage');
  await expect(page.locator('.experience-role.current')).toContainText('NSF RTG');
  await expect(page.getByRole('button', { name: /^Bacteriophage/ })).toBeVisible();

  // Too narrow for two columns, the page drops the model and keeps the record.
  await page.setViewportSize({ width: 900, height: 900 });
  await expect(name).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'IBM' })).toBeVisible();
  expect(errors).toEqual([]);
});
