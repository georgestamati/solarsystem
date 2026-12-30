import { expect, type Page, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

for (const [url, title, text] of [
  ['/', 'Solar System', 'Explore'],
  ['/galaxy', 'Galaxy – Solar System', 'The solar system'],
  ['/compare', 'Compare planets – Solar System', 'Neptune'],
  ['/discover', 'Discover – Solar System', 'Missions'],
  ['/events', 'Events – Solar System', 'See it in the galaxy'],
  ['/missions', 'Space missions – Solar System', 'Voyager 2'],
  ['/distances', 'Distances – Solar System', '4,515 million km'],
  ['/travel', 'Travel time – Solar System', '160.17 days'],
  ['/you', 'You in space – Solar System', '26.4 kg'],
  ['/quiz', 'Quiz – Solar System', 'Start the quiz'],
  ['/sun', 'Sun – Solar System', '5,500 °C'],
  ['/mars', 'Mars – Solar System', '6,792 km'],
] as const) {
  test(`${url} is readable before any script has run`, async ({ page }) => {
    await page.goto(url);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('main')).toContainText(text);
    // The script that applies a saved theme decides, not the build.
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  });
}

test('the galaxy has its planets, and all the buttons their place', async ({ page }) => {
  await page.goto('/galaxy');
  await expect(page.getByRole('link', { name: /^Open .* details$/ })).toHaveCount(9);
  await expect(page.getByRole('radiogroup', { name: 'Time per second' })).toBeVisible();
  const header = page.getByRole('banner');
  for (const name of ['Pause animations', 'Voice commands', 'Enter fullscreen']) {
    await expect(header.getByRole('button', { name })).toBeVisible();
  }
});

test('has no controls for motion where the system asks for less', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/galaxy');
  await expect(page.getByRole('button', { name: 'Pause animations' })).toBeHidden();
  await expect(page.getByRole('radiogroup', { name: 'Time per second' })).toBeHidden();
});

test.describe('with only the script for the preferences', () => {
  test.use({ javaScriptEnabled: true });

  test('has no speed control while the animations are paused', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('motion', 'paused'));
    await page.route(/main.*\.js/, (route) =>
      route.fulfill({ contentType: 'text/javascript', body: '' }),
    );
    await page.goto('/galaxy');
    await expect(page.getByRole('button', { name: 'Pause animations' })).toBeVisible();
    await expect(page.getByRole('radiogroup', { name: 'Time per second' })).toBeHidden();
  });
});

test.describe('on a slow connection', () => {
  test.use({ javaScriptEnabled: true });

  /** Opens a page, and returns a function that lets the app start. */
  const openWithoutApp = async (page: Page, url: string) => {
    let start: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (start = resolve));
    await page.route(/(main|chunk).*\.js/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(url, { waitUntil: 'commit' });
    return start;
  };

  test('the app keeps a weight that was entered before it started', async ({ page }) => {
    const start = await openWithoutApp(page, '/you');
    const weight = page.getByLabel('Weight on Earth');
    await weight.fill('100');
    start();
    const jupiter = page.getByRole('listitem').filter({ hasText: 'Jupiter' });
    await expect(jupiter).toContainText('235.7 kg');
    await expect(weight).toHaveValue('100');
  });

  test('the app shows a date that was picked before it started', async ({ page }) => {
    const start = await openWithoutApp(page, '/galaxy');
    const date = page.getByLabel('The planets on');
    await date.fill('1969-07-20');
    start();
    await expect(page).toHaveURL('/galaxy?date=1969-07-20');
    await expect(date).toHaveValue('1969-07-20');
  });

  test('the app leaves a date alone that is half typed when it starts', async ({ page }) => {
    const start = await openWithoutApp(page, '/galaxy');
    const date = page.getByLabel('The planets on');
    await date.focus();
    await page.keyboard.type('0720');
    start();
    // The marks of the prerendered page go away once the app has taken over.
    await expect(page.locator('[ngh]')).toHaveCount(0);
    await page.keyboard.type('1969');
    await expect(date).toHaveValue('1969-07-20');
    await expect(page).toHaveURL('/galaxy?date=1969-07-20');
  });

  test('the header never loses the open page', async ({ page }) => {
    const start = await openWithoutApp(page, '/compare');
    await expect(page.locator('nav [aria-current]')).toHaveText('Discover');
    await page.evaluate(() => {
      const link = document.querySelector('nav [aria-current]');
      new MutationObserver(() => {
        if (!link?.hasAttribute('aria-current')) {
          document.body.dataset['lost'] = '';
        }
      }).observe(document.body, { subtree: true, attributes: true });
    });
    start();
    await expect(page.locator('[ngh]')).toHaveCount(0);
    await page.getByRole('option', { name: 'Jupiter' }).click();
    await expect(page).toHaveURL(/jupiter/);
    await expect(page.locator('body')).not.toHaveAttribute('data-lost');
  });

  test('the quiz can only be started once the app has', async ({ page }) => {
    const start = await openWithoutApp(page, '/quiz');
    const button = page.getByRole('button', { name: 'Start the quiz' });
    await expect(button).toBeDisabled();
    start();
    await button.click();
    await expect(page.getByText('Question 1 of 10')).toBeVisible();
  });
});
