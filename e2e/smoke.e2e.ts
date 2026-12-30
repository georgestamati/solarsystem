import { expect, test } from './fixtures';

test('leads from the welcome page to a planet', async ({ page }) => {
  // The planets have to hold still for the click.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore' }).click();
  await expect(page).toHaveTitle('Galaxy – Solar System');

  await page.getByRole('link', { name: 'Open Mars details' }).click();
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
  await expect(page).toHaveURL('/saturn?moon=titan');
  await expect(page.getByRole('tooltip', { name: 'Titan' })).toBeVisible();

  // Finding the same moon again points at it again.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip', { name: 'Titan' })).toBeHidden();
  await page.keyboard.press('Control+K');
  await page.getByRole('combobox').fill('titan');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tooltip', { name: 'Titan' })).toBeVisible();

  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL('/uranus');
});

test('shows where the planets are on a date', async ({ page }) => {
  await page.goto('/galaxy?date=2022-12-08');
  const direction = async (name: string) => {
    const planet = await page.getByRole('link', { name: `Open ${name} details` }).boundingBox();
    const sun = await page.getByRole('link', { name: 'Open Sun details' }).boundingBox();
    const centre = (box: typeof planet) => [
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + (box?.height ?? 0) / 2,
    ];
    const [[x = 0, y = 0], [sunX = 0, sunY = 0]] = [centre(planet), centre(sun)];
    return Math.atan2(y - sunY, x - sunX);
  };
  // Mars and Earth on the same side of the Sun, once the scene has come in
  await expect(async () => {
    expect(Math.abs((await direction('Mars')) - (await direction('Earth')))).toBeLessThan(0.1);
  }).toPass();

  await page.getByRole('button', { name: 'Today' }).click();
  await expect(page).toHaveURL(/date=\d{4}-\d\d-\d\d$/);
  await page.getByRole('button', { name: 'Real' }).click();
  await expect(page).toHaveURL('/galaxy');
});

test('compares planets', async ({ page }) => {
  await page.goto('/compare');
  const selector = page.getByRole('group', { name: 'Planets to compare' });
  const diameters = page.getByRole('row', { name: /Diameter/ });
  await expect(diameters).toContainText('6,792 km'); // Earth and Mars are an example
  await selector.getByRole('button', { name: 'Mars' }).click();
  await selector.getByRole('button', { name: 'Jupiter' }).click();
  await expect(diameters).toContainText('142,984 km');
  await expect(selector.getByRole('button', { name: 'Jupiter' })).toBeFocused();

  // The comparison has an address of its own.
  await expect(page).toHaveURL('/compare?planets=earth,jupiter');
  await page.reload();
  await expect(diameters).toContainText('142,984 km');
  await expect(diameters).not.toContainText('6,792 km');
});

test('tells the weight and the age on other planets', async ({ page }) => {
  await page.goto('/you');
  await page.getByLabel('Weight on Earth').fill('100');
  await page.getByLabel('Date of birth').fill('1990-05-17');
  const jupiter = page.getByRole('listitem').filter({ hasText: 'Jupiter' });
  await expect(jupiter).toContainText('235.7 kg');
  await expect(jupiter).toContainText(/\d\.\d years/);
});

test('plays a round of the quiz with the keyboard', async ({ page }) => {
  await page.goto('/quiz');
  await page.getByRole('button', { name: 'Start' }).press('Enter');
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(`Question ${i} of 10`)).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 })).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status').filter({ hasText: /Right|Not quite/ })).toBeVisible();
    await page.getByRole('button', { name: i < 10 ? 'Next question' : 'See the result' }).click();
  }
  await expect(page.getByRole('heading', { name: /You got \d+ of 10 right/ })).toBeFocused();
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
