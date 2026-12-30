import { expect, test as base } from '@playwright/test';

/** Every test also fails on errors in the console and on missing files. */
export const test = base.extend<{ problems: string[] }>({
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
