import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

for (const [url, title, text] of [
  ['/', 'Solar System', 'Explore'],
  ['/galaxy', 'Galaxy – Solar System', 'The solar system'],
  ['/compare', 'Compare planets – Solar System', 'Neptune'],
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
