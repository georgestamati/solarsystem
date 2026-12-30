import { expect, testWithErrors as test } from './fixtures';

test.use({ serviceWorkers: 'allow' });

test('works without a network after the first visit', async ({ page, context }) => {
  await page.goto('/');
  // All files are stored once a page is under the control of the service worker.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    while (!(await caches.match('/data/solar-system.json'))) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);

  await context.setOffline(true);
  await page.goto('/compare');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto('/galaxy');
  await expect(page.getByRole('link', { name: 'Open Mars details' })).toBeAttached();

  // A planet nobody has looked at yet: its small map and its moons are there.
  await page.goto('/neptune');
  await expect(page.getByRole('tabpanel')).toBeVisible();
  const load = (src: string) =>
    page.evaluate(async (url) => (await fetch(url).catch(() => undefined))?.ok ?? false, src);
  expect(await load('/img/planets/neptune.jpg')).toBe(true);
  expect(await load('/img/moons/neptune/triton.jpg')).toBe(true);
  await page.getByRole('button', { name: 'View images' }).click();
  await expect(page.getByText('This image could not be loaded.')).toBeVisible();
});
