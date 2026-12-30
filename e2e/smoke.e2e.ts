import { expect, test as base } from '@playwright/test';

/** Every test also fails on errors in the console and on missing files. */
const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        // Navigating again during the animation between two pages cuts it short, which is fine.
        const isTransition = /Transition was (skipped|aborted)/.test(message.text());
        if (message.type() === 'error' && !isTransition) {
          problems.push(message.text());
        }
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

test('leads from the welcome page to a planet', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveTitle('Galaxy – Solar System');

  // The planets never stop moving, so the click cannot wait for them to hold still.
  await page.getByRole('link', { name: 'Open Mars details' }).dispatchEvent('click');
  await expect(page.getByRole('heading', { name: 'Mars', level: 1 })).toBeVisible();
  await expect(page.getByRole('tabpanel')).toContainText('6,792 km');

  await page.getByRole('tab', { name: 'Introduction' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('Red Planet');
});

test('finds a moon with the keyboard', async ({ page }) => {
  await page.goto('/galaxy');
  // The shortcuts work once the app has started.
  await expect(page.getByRole('link', { name: 'Open Saturn details' })).toBeAttached();
  await page.keyboard.press('Control+K');
  await page.getByRole('combobox').fill('titan');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/saturn');
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL('/uranus');
});

test('compares planets', async ({ page }) => {
  await page.goto('/compare');
  const selector = page.getByRole('group', { name: 'Planets to compare' });
  await selector.getByRole('button', { name: 'Earth' }).click();
  await selector.getByRole('button', { name: 'Jupiter' }).click();
  await expect(page.getByRole('row', { name: /Diameter/ })).toContainText('142,984 km');
});

test('remembers the theme', async ({ page }) => {
  await page.goto('/galaxy');
  const theme = page.locator('html');
  const before = await theme.getAttribute('data-theme');
  await page.getByRole('button', { name: /Switch to .* theme/ }).click();
  await expect(theme).not.toHaveAttribute('data-theme', before ?? '');
  const after = await theme.getAttribute('data-theme');
  await page.reload();
  await expect(theme).toHaveAttribute('data-theme', after ?? '');
});

test('explains that a page does not exist', async ({ page }) => {
  await page.goto('/pluto');
  await expect(page.getByRole('heading', { name: 'Lost in space' })).toBeVisible();
});

test('changes pages without animation for those who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/saturn');
  await expect(page.getByRole('heading', { name: 'Saturn', level: 1 })).toBeVisible();

  // Notes the animations of the page change at the moment they would start.
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      void transition.ready.then(() => {
        document.body.dataset['animations'] = document
          .getAnimations()
          .map(({ effect }) => (effect as KeyframeEffect).pseudoElement ?? '')
          .filter((name) => name.startsWith('::view-transition'))
          .join();
      });
      return transition;
    };
  });
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('body')).toHaveAttribute('data-animations', '');
});
