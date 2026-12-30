import { AxeBuilder } from '@axe-core/playwright';
import { type Page } from '@playwright/test';
import { expect, test } from './fixtures';

const openGalaxy = async (page: Page) => {
  await page.goto('/galaxy');
  // The planets come with the data.
  await expect(page.getByRole('link', { name: 'Open Mars details' })).toBeAttached();
};

const states: Record<string, (page: Page) => Promise<unknown>> = {
  welcome: (page) => page.goto('/'),
  galaxy: openGalaxy,
  planet: (page) => page.goto('/saturn'),
  'card of a moon': (page) => page.goto('/saturn?moon=titan'),
  gallery: async (page) => {
    await page.goto('/mars');
    await page.getByRole('button', { name: 'View images' }).click();
  },
  comparison: async (page) => {
    await page.goto('/compare');
    await page.getByRole('option', { name: 'Sun' }).click();
    await expect(page.getByRole('table')).toContainText('1,391,400 km');
  },
  discover: (page) => page.goto('/discover'),
  events: (page) => page.goto('/events'),
  missions: (page) => page.goto('/missions?body=mars'),
  distances: (page) => page.goto('/distances'),
  'travel time': (page) => page.goto('/travel'),
  'you in space': async (page) => {
    await page.goto('/you');
    await page.getByLabel('Weight on Earth').fill('');
    await expect(page.getByText('Enter a weight')).toBeVisible();
  },
  quiz: async (page) => {
    await page.goto('/quiz');
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('main').getByRole('listitem').getByRole('button').first().click();
    await expect(page.getByRole('button', { name: 'Next question' })).toBeVisible();
  },
  search: async (page) => {
    await openGalaxy(page);
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('combobox').fill('ti');
  },
  help: async (page) => {
    await openGalaxy(page);
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
  },
  'unknown page': (page) => page.goto('/pluto'),
};

for (const colorScheme of ['dark', 'light'] as const) {
  for (const [name, open] of Object.entries(states)) {
    test(`${name} passes the automatic checks (${colorScheme})`, async ({ page }) => {
      // Without animations, which would be measured halfway.
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await open(page);
      await expect(page.locator('h1')).toBeAttached(); // Hidden from screen readers below a dialog
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    });
  }
}

for (const name of ['Search', 'Keyboard shortcuts']) {
  test(`${name} opens and closes with the keyboard and gives the focus back`, async ({ page }) => {
    await page.goto('/galaxy');
    const button = page.getByRole('banner').getByRole('button', { name });
    await button.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(':focus')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
    await expect(page).toHaveURL('/galaxy');
  });
}
