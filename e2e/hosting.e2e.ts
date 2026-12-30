import { expect, test, testWithErrors } from './fixtures';

// As on GitHub Pages, where the app is not at the root of the site.
const BASE = 'http://localhost:4301/solarsystem';

test('works below the root of a site', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' }); // With the stars
  const missing: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400 || !response.url().startsWith(BASE)) {
      missing.push(response.url());
    }
  });
  await page.goto(`${BASE}/`);
  await expect(page.locator('app-root .app')).toHaveCSS('background-image', /stars/);
  await page.getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveURL(`${BASE}/galaxy`);
  await page.getByLabel('The planets on').fill('1969-07-20');
  await expect(page).toHaveURL(`${BASE}/galaxy?date=1969-07-20`);
  await page.reload();
  await expect(page.getByLabel('The planets on')).toHaveValue('1969-07-20');

  await page.goto(`${BASE}/mars`);
  await expect(page.getByRole('link', { name: 'Mars', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(`${BASE}/jupiter`);
  await page.getByRole('button', { name: 'View images' }).click();
  await expect(page.getByRole('dialog').getByRole('img')).toBeVisible();
  expect(await page.evaluate(async () => (await document.fonts.load('1em Saira')).length)).toBe(1);
  expect(missing).toEqual([]);
});

testWithErrors('explains there that a page does not exist', async ({ page }) => {
  const response = await page.goto(`${BASE}/pluto`);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Lost in space' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to the galaxy' }).click();
  await expect(page).toHaveURL(`${BASE}/galaxy`);
});

testWithErrors.describe('with its service worker', () => {
  testWithErrors.use({ serviceWorkers: 'allow' });

  testWithErrors('works there without a network, too', async ({ page, context }) => {
    await page.goto(`${BASE}/`);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      while (!(await caches.match('/solarsystem/data/solar-system.json'))) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    });
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
      .toBe(true);
    await context.setOffline(true);
    await page.goto(`${BASE}/neptune`);
    await expect(page.getByRole('tabpanel')).toContainText('49,528 km');
  });
});
