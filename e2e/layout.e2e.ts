import { expect, test } from './fixtures';

const SIDEWAYS = { width: 740, height: 340 };

test('brings the link of the current page into view on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/neptune');
  const nav = page.getByRole('navigation');
  await expect(nav.getByRole('link', { name: 'Neptune' })).toBeInViewport({ ratio: 1 });
  await nav.getByRole('link', { name: 'Uranus' }).click();
  await expect(nav.getByRole('link', { name: 'Uranus' })).toBeInViewport({ ratio: 1 });
  await page.goto('/compare');
  await expect(nav.getByRole('link', { name: 'Discover' })).toBeInViewport({ ratio: 1 });
});

test('returns to where the user was with the back button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mars');
  const main = page.getByRole('main');
  await main.evaluate((element) => (element.scrollTop = 250));
  await page.getByRole('link', { name: 'Jupiter' }).click();
  await expect(page.getByRole('heading', { name: 'Jupiter', level: 1 })).toBeVisible();
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBe(0);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Mars', level: 1 })).toBeVisible();
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBe(250);
});

test('keeps the page in place when it brings a link or a moon into view', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto('/uranus?moon=oberon');
  await expect(page.getByRole('tooltip', { name: 'Oberon' })).toBeVisible();
  const { x, y } = (await page.getByRole('banner').boundingBox()) ?? {};
  expect([x, y]).toEqual([0, 0]);
});

test('fits a card on the screen of a phone on its side, above the text', async ({ page }) => {
  await page.setViewportSize(SIDEWAYS);
  await page.goto('/mars?moon=deimos');
  const card = page.getByRole('tooltip', { name: 'Deimos' });
  await expect(card).toBeInViewport({ ratio: 1 });
  const isOnTop = await card.evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
  });
  expect(isOnTop).toBe(true);
});

for (const viewport of [{ width: 320, height: 256 }, { width: 390, height: 844 }, SIDEWAYS]) {
  test(`has room for everything at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/galaxy');
    const sky = await page.locator('.sky').boundingBox();
    expect(sky?.height).toBeGreaterThan(150);
    for (const control of [
      page.getByRole('button', { name: 'Today' }),
      page.getByRole('radio', { name: 'Stop' }),
      page.getByRole('radio', { name: 'Year' }),
    ]) {
      await control.scrollIntoViewIfNeeded();
      await expect(control).toBeInViewport({ ratio: 1 });
    }

    await page.goto('/mars');
    const panel = await page.getByRole('tabpanel').boundingBox();
    expect(panel?.width).toBeGreaterThan(250);
    const nav = await page.getByRole('navigation').boundingBox();
    expect(nav?.width).toBeGreaterThan(250);
    // Nothing sticks out at the side.
    for (const url of ['/mars', '/discover', '/events', '/missions', '/distances', '/travel']) {
      await page.goto(url);
      const overflow = await page
        .getByRole('main')
        .evaluate((main) => main.scrollWidth - main.clientWidth);
      expect([url, overflow]).toEqual([url, 0]);
    }
  });
}

test('applies the saved preferences before the app has started', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'light');
    localStorage.setItem('motion', 'paused');
  });
  await page.route(/main.*\.js/, (route) =>
    route.fulfill({ contentType: 'text/javascript', body: '' }),
  );
  await page.goto('/pluto');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-motion-paused', '');
  await expect(page.locator('meta[name=theme-color]').first()).toHaveAttribute(
    'content',
    '#e9eff7',
  );
});

test('shows planets on a phone large enough to tap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/galaxy');
  const mercury = await page.getByRole('link', { name: 'Open Mercury details' }).boundingBox();
  expect(mercury?.width).toBeGreaterThan(9);
  expect(mercury?.height).toBeGreaterThan(8);
});

test('prints the figures and nothing that does not belong on paper', async ({ page }) => {
  await page.goto('/mars');
  await expect(page.getByRole('tabpanel')).toContainText('6,792 km');
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await expect(page.getByRole('heading', { name: 'Mars', level: 1 })).toBeVisible();
  await expect(page.getByRole('tabpanel')).toBeVisible();
  await expect(page.getByRole('tab').first()).toBeHidden();
  await expect(page.locator('header')).toBeHidden();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.getByRole('tabpanel')).toHaveCSS('color', /rgb\((\d|[1-4]\d), /);
});

test('prints the galaxy without its controls', async ({ page }) => {
  await page.goto('/galaxy');
  const mars = page.getByRole('link', { name: 'Open Mars details' });
  await expect(mars).toBeAttached();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('radiogroup', { name: 'Time per second' })).toBeHidden();
  const sky = await page.locator('.sky').boundingBox();
  expect(sky?.height).toBeGreaterThan(300);
  await expect(mars).toBeInViewport();
});

test('does not print the empty space between the planets', async ({ page }) => {
  await page.goto('/distances');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('heading', { name: 'Neptune' })).toBeVisible();
  const height = await page.getByRole('main').evaluate((main) => main.scrollHeight);
  expect(height).toBeLessThan(2000);
});
