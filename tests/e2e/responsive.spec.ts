import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: '360', width: 360, height: 800 },
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
];

for (const vp of VIEWPORTS) {
  test.describe(`responsive layout @ ${vp.name}px`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test(`home and menu have no horizontal overflow or clipped header @ ${vp.name}px`, async ({
      page,
    }) => {
      for (const route of ['/', '/menu']) {
        await page.goto(route);
        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(metrics.scrollWidth, `${route} overflow at ${vp.width}px`).toBeLessThanOrEqual(
          metrics.clientWidth,
        );
      }
    });
  });
}

test('category filter tabs filter menu cards on /menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/menu');

  const cards = page.locator('[data-menu-card]:visible');
  await expect(cards).toHaveCount(6);

  await page.getByRole('button', { name: /Bakso/ }).click();
  await expect(cards).toHaveCount(1);

  await page.getByRole('button', { name: /Minuman/ }).click();
  await expect(cards).toHaveCount(1);

  await page.getByRole('button', { name: /Semua/ }).click();
  await expect(cards).toHaveCount(6);
});
