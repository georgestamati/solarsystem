import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

for (const [url, title, text] of [
  ['/', 'Solar System', 'Explore'],
  ['/galaxy', 'Galaxy – Solar System', 'The solar system'],
  ['/compare', 'Compare planets – Solar System', 'Neptune'],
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
  await expect(page.getByRole('slider')).toBeVisible();
  const header = page.getByRole('banner');
  for (const name of ['Pause animations', 'Voice commands', 'Enter fullscreen']) {
    await expect(header.getByRole('button', { name })).toBeVisible();
  }
});

test('has no controls for motion where the system asks for less', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/galaxy');
  await expect(page.getByRole('button', { name: 'Pause animations' })).toBeHidden();
  await expect(page.getByRole('slider')).toBeHidden();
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
    await expect(page.getByRole('slider')).toBeHidden();
  });
});
