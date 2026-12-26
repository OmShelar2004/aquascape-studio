import { expect, test, type Page } from '@playwright/test';
import type { DesignDocument } from '../src/types/design';

const field = (page: Page, name: string) =>
  page.getByRole('textbox', { name: new RegExp(`^${name} \\(`) });
const view = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const saved = (page: Page): Promise<DesignDocument> =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).document,
    `aquascape:project:${page.url().split('/').pop()}`,
  );
const settled = async (page: Page) => {
  await expect(page.getByText('Saved in this browser')).toBeVisible();
  return saved(page);
};

/** Pixels per centimetre and the screen position of the tank's middle in the front view. */
async function frontView(page: Page, tank = { length: 60, height: 36, glass: 0.6 }) {
  await view(page, 'Front').click();
  await page.waitForTimeout(500);
  const box = (await page.locator('canvas').boundingBox())!;
  const scale = Math.min(box.width / (tank.length + 16.8), box.height / (tank.height + 19.6));
  const at = (across: number, up: number) => ({
    x: box.x + box.width / 2 + across * scale,
    y: box.y + box.height / 2 - (up - tank.height / 2) * scale,
  });
  return { scale, at };
}

const card = (page: Page, name: string) =>
  page.getByRole('button', { name: `Add ${name}`, exact: true });

async function dragCard(page: Page, name: string, to: { x: number; y: number }) {
  await card(page, name).scrollIntoViewIfNeeded();
  const box = (await card(page, name).boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 40, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
}

let problems: string[];
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  await page.goto('/create');
  await page.getByRole('button', { name: 'Create tank' }).click();
  await page.waitForURL('**/editor/*');
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(1200);
});

test('drags a stone into the tank where the pointer lets go', async ({ page }) => {
  const { at } = await frontView(page);
  await dragCard(page, 'Dragon Stone, tall', at(-12, 10));
  // Nothing is added until the button is released.
  expect((await saved(page)).objects).toHaveLength(0);
  await page.mouse.up();
  await expect(page.getByRole('textbox', { name: 'Object name' })).toHaveValue('Dragon Stone');
  const { objects } = await settled(page);
  expect(objects).toHaveLength(1);
  expect(objects[0].assetId).toBe('dragon-stone-tall');
  expect(objects[0].position[0]).toBeCloseTo(-12, 0);
  await expect(field(page, 'Off floor')).toHaveValue('0');
  await page.keyboard.press('Control+z');
  await expect(page.getByText('Empty tank')).toBeVisible();
  expect(problems).toEqual([]);
});

test('follows depth in the top view and keeps drops inside the glass', async ({ page }) => {
  await view(page, 'Top').click();
  await page.waitForTimeout(500);
  const box = (await page.locator('canvas').boundingBox())!;
  const scale = Math.min(box.width / 76.8, box.height / 49.6);
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await dragCard(page, 'Lava Rock, small', { x: centre.x + 15 * scale, y: centre.y + 6 * scale });
  await page.mouse.up();
  await dragCard(page, 'Lava Rock, small', { x: box.x + 4, y: box.y + 200 });
  await page.mouse.up();
  const { objects } = await settled(page);
  expect(objects[0].position[0]).toBeCloseTo(15, 0);
  expect(objects[0].position[2]).toBeCloseTo(6, 0);
  await expect(page.locator('dt:text("Left glass") + dd')).toHaveText('0 cm');
});

test('cancels a drag with Escape or by letting go outside the tank', async ({ page }) => {
  const { at } = await frontView(page);
  await dragCard(page, 'Seiryu Stone, peak', at(0, 10));
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await dragCard(page, 'Seiryu Stone, peak', { x: 1300, y: 500 });
  await page.mouse.up();
  await dragCard(page, 'Seiryu Stone, peak', { x: 60, y: 300 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  expect((await saved(page)).objects).toHaveLength(0);
});

test('adds by click and by keyboard, and downloads a model once for all copies', async ({
  page,
}) => {
  const downloads: string[] = [];
  page.on('request', (r) => r.url().includes('.glb') && downloads.push(r.url()));
  await card(page, 'Lava Rock, small').click();
  await card(page, 'Lava Rock, small').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  expect((await settled(page)).objects).toHaveLength(2);
  expect(downloads).toHaveLength(1);
  expect(downloads[0]).toMatch(/lava-rock-small\.glb\?v=/);
});

test('searches, filters and previews', async ({ page }) => {
  const library = page.getByRole('region', { name: 'Library', exact: true });
  await page.getByRole('searchbox').fill('lava tall');
  await expect(library.getByRole('button', { name: /^Add / })).toHaveCount(1);
  await page.getByRole('searchbox').fill('granite');
  await expect(page.getByText('Nothing matches')).toBeVisible();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Wood', exact: true }).click();
  await expect(library.getByRole('button', { name: /^Add / })).toHaveCount(10);
  await page.getByRole('button', { name: 'Look closer at Red Moor Wood, arch' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('not a scan of a real piece')).toBeVisible();
  await expect(dialog.locator('canvas')).toBeVisible();
  await dialog.getByRole('button', { name: 'Add to tank' }).click();
  await expect(dialog).toBeHidden();
  expect((await settled(page)).objects[0].assetId).toBe('red-moor-wood-arch');
  expect(problems).toEqual([]);
});

test('explains a failed download, keeps the design, and recovers', async ({ page }) => {
  await page.route('**/ohko-stone-slab.glb*', (route) => route.abort());
  await card(page, 'Ohko Stone, slab').click();
  const notice = page.getByRole('alert').filter({ hasText: 'Couldn’t download: Ohko Stone' });
  await expect(notice).toBeVisible();
  expect((await settled(page)).objects).toHaveLength(1);
  await page.unroute('**/ohko-stone-slab.glb*');
  await notice.getByRole('button', { name: 'Try again' }).click();
  await page.waitForTimeout(1500);
  await expect(notice).toBeHidden();
});

test('moves, turns, locks and undoes', async ({ page }) => {
  await card(page, 'Dragon Stone, boulder').click();
  const { scale, at } = await frontView(page);
  const before = (await settled(page)).objects[0];
  const start = at(before.position[0], before.position[1]);
  // The handle points towards the camera's side, so it can be on either side of the stone.
  let after = before;
  for (const side of [50, -50]) {
    await page.mouse.move(start.x + side, start.y);
    await page.waitForTimeout(150);
    await page.mouse.down();
    await page.mouse.move(start.x + side + 6 * scale, start.y, { steps: 8 });
    await page.mouse.up();
    after = (await settled(page)).objects[0];
    if (after.position[0] !== before.position[0]) break;
  }
  expect(after.position[0] - before.position[0]).toBeCloseTo(6, 0);
  await page.keyboard.press('Control+z');
  await expect(field(page, 'Across')).toHaveValue('0');

  await field(page, 'Turn').fill('45');
  await field(page, 'Turn').press('Enter');
  await page.getByRole('button', { name: 'Lock Dragon Stone' }).click();
  await page.keyboard.press('Delete');
  await page.getByRole('button', { name: 'Unlock Dragon Stone' }).click();
  const { objects } = await settled(page);
  expect(objects[0].rotation[1]).toBe(45);
  expect(objects[0].locked).toBe(false);
});

test('reopens exactly what was saved, and corrects impossible tank sizes', async ({ page }) => {
  await card(page, 'Bonsai Driftwood, tree').click();
  await page.keyboard.press('Escape');
  await field(page, 'Length').fill('-10');
  await field(page, 'Length').press('Enter');
  await expect(field(page, 'Length')).toHaveValue('15');
  await page.getByRole('button', { name: '120 cm' }).click();
  const before = await settled(page);
  await page.reload();
  await page.locator('canvas').waitFor();
  await page.waitForTimeout(800);
  expect(await saved(page)).toEqual(before);
  await expect(page.getByText('Bonsai Driftwood').last()).toBeVisible();
});

test('works on a phone: tap to add, no sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await card(page, 'Lava Rock, boulder').click();
  await page.getByRole('button', { name: 'Tank and objects' }).click();
  await expect(page.getByRole('textbox', { name: 'Object name' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
