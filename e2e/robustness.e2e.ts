import { expect, test, testWithErrors } from './fixtures';

test('Escape closes the card of a moon before it leaves the page', async ({ page }) => {
  await page.goto('/saturn');
  await page.getByRole('button', { name: 'Titan' }).hover();
  const card = page.getByRole('tooltip', { name: 'Titan' });
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(page).toHaveURL('/saturn');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/galaxy');
});

test('steps through the gallery with the keys, also after a click on the picture', async ({
  page,
}) => {
  await page.goto('/mars');
  await page.getByRole('button', { name: 'View images' }).click();
  await page.getByRole('dialog').getByRole('img').click();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Phobos (2 of 3)')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL('/mars');
});

test('keeps the active search result in view', async ({ page }) => {
  await page.goto('/galaxy');
  await expect(page.getByRole('link', { name: 'Open Saturn details' })).toBeAttached();
  await page.keyboard.press('Control+K');
  await page.getByRole('combobox').fill('a');
  // The pointer selects a result, and then rests on the list, which moves below it.
  await page.getByRole('option').nth(3).hover();
  await page.mouse.move(640, 400);
  await page.getByRole('option').nth(3).hover();
  const active = page.getByRole('option', { selected: true });
  await expect(active).toHaveId('result-3');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowUp'); // past the first result to the last ones
  }
  await expect(active).toHaveId('result-12');
  await expect(active).toBeInViewport();
});

test('pauses everything that moves without end, also on the next visit', async ({ page }) => {
  const running = () =>
    page.evaluate(
      () =>
        document.getAnimations().filter(({ playState, effect }) => {
          return playState === 'running' && effect?.getTiming().iterations === Infinity;
        }).length,
    );
  await page.goto('/galaxy');
  await expect.poll(running).toBeGreaterThan(9);
  await page.getByRole('button', { name: 'Pause animations' }).click();
  await expect.poll(running).toBe(0);
  const angles = () =>
    page
      .locator('.orbit')
      .evaluateAll((orbits) =>
        orbits.map((orbit) => (orbit as HTMLElement).style.getPropertyValue('--angle')),
      );
  const before = await angles();
  await page.waitForTimeout(300);
  expect(await angles()).toEqual(before);
  await page.goto('/saturn');
  await expect(page.getByRole('heading', { name: 'Saturn', level: 1 })).toBeVisible();
  expect(await running()).toBe(0);
  await page.getByRole('button', { name: 'Play animations' }).click();
  await expect.poll(running).toBeGreaterThan(0);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('a planet opens when a finger only just misses it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/galaxy?date=2022-12-08');
    const neptune = page.getByRole('link', { name: 'Open Neptune details' });
    const box = await neptune.boundingBox();
    expect(box).not.toBeNull();
    const { x, y, width, height } = box ?? { x: 0, y: 0, width: 0, height: 0 };
    // 15px away from the centre is far outside the visible disc.
    await page.touchscreen.tap(x + width / 2 - 15, y + height / 2);
    await expect(page).toHaveURL('/neptune');
  });
});

testWithErrors('says that a page could not be loaded, and tries again', async ({ page }) => {
  await page.goto('/galaxy');
  await expect(page.getByRole('link', { name: 'Open Mars details' })).toBeAttached();
  await page.route(/(planet-detail|chunk).*\.js/, (route) => route.abort());
  await page.keyboard.press('Control+K');
  await page.getByRole('combobox').fill('mars');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('could not be loaded');

  await page.unrouteAll();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Mars', level: 1 })).toBeVisible();
});

testWithErrors('says that the planets are loading, or could not be loaded', async ({ page }) => {
  let respond: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (respond = resolve));
  await page.route('**/data/solar-system.json', async (route) => {
    await held;
    await route.fulfill({ status: 404 });
  });
  // The planets' own pages come with the data.
  await page.goto('/pluto');
  await expect(page.getByRole('status')).toContainText('Loading');
  respond();
  await expect(page.getByRole('alert')).toContainText('could not be loaded');

  await page.unrouteAll();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert')).toBeHidden();
  await page.getByRole('link', { name: 'Mars' }).click();
  await expect(page.getByRole('heading', { name: 'Mars', level: 1 })).toBeVisible();
});
