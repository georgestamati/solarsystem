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

test('changes tabs with the keyboard, without leaving the planet', async ({ page }) => {
  await page.goto('/mars');
  await expect(page.locator('[ngh]')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Profile' }).focus();
  await page.keyboard.press('ArrowRight');
  const introduction = page.getByRole('tab', { name: 'Introduction' });
  await expect(introduction).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(introduction).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Introduction' })).toContainText('Red Planet');
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Description' })).toBeFocused();
  await page.keyboard.press('ArrowRight'); // Around to the first one
  await expect(page.getByRole('tab', { name: 'Profile' })).toBeFocused();
  await expect(page).toHaveURL('/mars');
});

test('sets the speed with the arrow keys', async ({ page }) => {
  await page.goto('/galaxy?date=2000-01-01');
  await expect(page.locator('[ngh]')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Stop' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked();
  await expect(page).toHaveURL('/galaxy');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Stop' })).toBeChecked();
  await expect(page).toHaveURL(/date=2000/);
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
  // Mars and Earth both at 76° against the clock, and Neptune at 353°. The scene is tilted, so
  // they appear lower than that. Once the scene has come in:
  await expect(async () => {
    const [mars, earth, neptune] = [
      await direction('Mars'),
      await direction('Earth'),
      await direction('Neptune'),
    ];
    expect(Math.abs(mars - earth)).toBeLessThan(0.1);
    expect(earth).toBeGreaterThan(-1.3);
    expect(earth).toBeLessThan(-0.6);
    expect(Math.abs(neptune)).toBeLessThan(0.1);
  }).toPass();

  await page.getByRole('button', { name: 'Today' }).click();
  await expect(page).toHaveURL(/date=\d{4}-\d\d-\d\d$/);
  await page.getByRole('radio', { name: 'Month' }).click();
  await expect(page).toHaveURL('/galaxy');
});

test('lets time pass, with the date and the planets in step', async ({ page }) => {
  await page.goto('/galaxy?date=2000-01-01');
  const field = page.getByLabel('The planets on');
  const angle = () =>
    page
      .locator('.orbit--mars')
      .evaluate((orbit) => parseFloat(orbit.style.getPropertyValue('--angle')));
  const start = await angle();
  await page.getByRole('radio', { name: 'Year' }).click();
  await expect(page).toHaveURL('/galaxy');
  await expect(field).toHaveValue(/^200[1-9]/);
  await page.getByRole('radio', { name: 'Stop' }).click();

  await expect(page).toHaveURL(/date=/);
  const day = new URL(page.url()).searchParams.get('date') ?? '';
  await expect(field).toHaveValue(day);
  const stopped = await angle();
  expect(stopped).not.toBe(start);
  // The address leads to the same sky.
  await page.reload();
  await expect(field).toHaveValue(day);
  expect(await angle()).toBeCloseTo(stopped, 5);
});

test('lets the date be typed part by part', async ({ page }) => {
  await page.goto('/galaxy?date=2022-12-31');
  const field = page.getByRole('textbox', { name: 'The planets on' });
  await field.focus();
  await page.keyboard.type('1105'); // On the way there is a 31 November.
  await expect(field).toHaveValue('2022-11-05');
  await expect(page).toHaveURL('/galaxy?date=2022-11-05');

  await page.keyboard.type('1066');
  await expect(page.getByText('Pick a day from 1600 to 3000.')).toBeHidden();
  await page.keyboard.press('Shift+Tab');
  await page.getByRole('radio', { name: 'Month' }).focus();
  await expect(page.getByText('Pick a day from 1600 to 3000.')).toBeVisible();
  await page.getByRole('radio', { name: 'Month' }).click();
  await expect(field).toHaveValue(/^20/);
  await expect(page.getByText('Pick a day from 1600 to 3000.')).toBeHidden();
});

test('starts over with a link to the page that is open', async ({ page }) => {
  await page.goto('/galaxy');
  const field = page.getByLabel('The planets on');
  await field.fill('1969-07-20');
  await expect(page).toHaveURL('/galaxy?date=1969-07-20');
  await page.getByRole('link', { name: 'Galaxy' }).click();
  await expect(page).toHaveURL('/galaxy');
  await field.blur();
  await expect(field).toHaveValue(/^20/);
  await expect(page.getByRole('radio', { name: 'Month' })).toBeChecked();
});

test('leads from an event to the sky of that day', async ({ page }) => {
  await page.goto('/galaxy');
  await page.getByRole('link', { name: 'Discover' }).click();
  await page.getByRole('main').getByRole('link', { name: 'Events' }).click();
  await expect(page.getByRole('link', { name: 'Discover' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  const events = page.getByRole('main').getByRole('listitem');
  await expect(events).toHaveCount(12);
  const day = (await events.first().locator('time').getAttribute('datetime')) ?? '';
  await events.first().getByRole('link').click();
  await expect(page).toHaveURL(`/galaxy?date=${day}`);
  await expect(page.getByLabel('The planets on')).toHaveValue(day);
});

test('leads from a planet to its missions and back', async ({ page }) => {
  await page.goto('/neptune');
  await page.getByRole('link', { name: 'Space missions' }).click();
  await expect(page).toHaveURL('/missions?body=neptune');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Voyager 2']);
  await page.getByRole('option', { name: 'Sun' }).click();
  await expect(page).toHaveURL('/missions?body=sun');
  await page.getByRole('main').getByRole('link', { name: 'Sun' }).first().click();
  await expect(page.getByRole('heading', { name: 'Sun', level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('option', { name: 'Sun', selected: true })).toBeVisible();
});

for (const height of [340, 1920]) {
  test(`travels from the Sun to Neptune and back (${height} px high)`, async ({ page }) => {
    await page.setViewportSize({ width: 1080, height });
    await page.goto('/distances');
    const names = ['Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus'];
    const status = page.getByRole('main').getByRole('status');
    await expect(page.getByText('0 million km', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Previous: Sun' })).toBeDisabled();
    for (const name of [...names.slice(1), 'Neptune']) {
      await page.getByRole('button', { name: `Next: ${name}` }).press('Enter');
      await expect(status).toContainText(name);
      await expect(page.getByRole('heading', { name })).toBeInViewport();
    }
    // The focus stays where it is, although the button leads no further.
    const down = page.getByRole('button', { name: 'Next: Neptune' });
    await expect(down).toBeDisabled();
    await expect(down).toBeFocused();
    for (const name of names.reverse()) {
      await page.getByRole('button', { name: `Previous: ${name}` }).press('Enter');
      await expect(status).toContainText(name);
    }
    await expect(page.getByRole('button', { name: 'Previous: Sun' })).toBeFocused();
  });
}

test('jumps two planets further with two quick presses', async ({ page }) => {
  await page.goto('/distances');
  await page.getByRole('button', { name: 'Next: Mercury' }).click();
  await page.getByRole('button', { name: 'Next: Venus' }).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('Venus');
});

test('brings the events up to date after a while', async ({ page }) => {
  await page.clock.setFixedTime('2027-03-01T12:00:00Z');
  await page.goto('/events');
  const first = page.getByRole('main').getByRole('listitem').first();
  await expect(first).toContainText('Mercury between the Earth and the Sun');
  await expect(first.locator('time')).toHaveAttribute('datetime', '2027-06-23');
  await expect(first.getByRole('link')).toHaveAttribute('href', '/galaxy?date=2027-06-23');
});

test('compares planets', async ({ page }) => {
  await page.goto('/compare');
  const selector = page.getByRole('listbox', { name: 'Planets to compare' });
  const diameters = page.getByRole('row', { name: /Diameter/ });
  await expect(diameters).toContainText('6,792 km'); // Earth and Mars are an example
  await selector.getByRole('option', { name: 'Mars' }).click();
  await selector.getByRole('option', { name: 'Jupiter' }).click();
  await expect(diameters).toContainText('142,984 km');
  await expect(selector.getByRole('option', { name: 'Jupiter' })).toBeFocused();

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

test('lets the birthday be typed part by part', async ({ page }) => {
  await page.goto('/you');
  const field = page.getByRole('textbox', { name: 'Date of birth' });
  await field.fill('1990-05-31');
  await field.focus();
  await page.keyboard.type('0215'); // On the way there is a 31 February.
  await expect(field).toHaveValue('1990-02-15');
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

test('takes a date out of the address that cannot be shown', async ({ page }) => {
  await page.goto('/galaxy?date=1066-10-14');
  await expect(page).toHaveURL('/galaxy');
  await expect(page.getByLabel('The planets on')).toHaveValue(/^20/);
});
