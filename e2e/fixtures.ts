import { expect, type Page, test as base } from '@playwright/test';

/**
 * The pages arrive as finished HTML, whose buttons work once the app has started. Until
 * then, Angular's marks for taking the HTML over are there.
 */
const startWithApp = (page: Page): void => {
  const goto = page.goto.bind(page);
  page.goto = async (...args) => {
    const response = await goto(...args);
    await expect(page.locator('[ngh]')).toHaveCount(0);
    return response;
  };
};

/** For tests that provoke errors. */
export const testWithErrors = base.extend({
  page: async ({ page }, use) => {
    startWithApp(page);
    await use(page);
  },
});

/** Every test also fails on errors in the console and on missing files. */
export const test = testWithErrors.extend<{ problems: string[] }>({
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

export { expect };
