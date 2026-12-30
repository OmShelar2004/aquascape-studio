import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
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
  await expect(library.getByRole('button', { name: /^Add / })).toHaveCount(20);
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
  await page.keyboard.press('w');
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
  const fit = page.getByRole('button', { name: 'Fit tank in view (F)' });
  await expect(fit).toBeInViewport({ ratio: 1 });
  await card(page, 'Lava Rock, boulder').click();
  await page.getByRole('button', { name: 'Tank and objects' }).click();
  await expect(page.getByRole('textbox', { name: 'Object name' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

const useLayout = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Layouts', exact: true }).click();
  await page.getByRole('button', { name: `Use ${name} layout` }).click();
};

test('starts from a layout, turns it as one piece, and undoes it', async ({ page }) => {
  await useLayout(page, 'Iwagumi');
  await expect(page.getByRole('textbox', { name: 'Group name' })).toHaveValue('Iwagumi');
  const before = await settled(page);
  expect(before.objects).toHaveLength(5);
  await field(page, 'Turn by').fill('10');
  await field(page, 'Turn by').press('Enter');
  const after = await settled(page);
  const gap = ({ objects: [a, b] }: DesignDocument) =>
    Math.hypot(...a.position.map((v, i) => v - b.position[i]));
  expect(gap(after)).toBeCloseTo(gap(before), 3);
  expect(after.objects[0].position).not.toEqual(before.objects[0].position);
  await field(page, 'Turn by').fill('90');
  await field(page, 'Turn by').press('Enter');
  await expect(page.getByText('That doesn’t fit in this tank')).toBeVisible();
  await useLayout(page, 'Island');
  expect((await settled(page)).groups.map((g) => g.name)).toEqual(['Island']);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  expect(await settled(page)).toEqual(after);
  expect(problems).toEqual([]);
});

test('selects several in the 3D view, drags them together, and groups them', async ({ page }) => {
  await page.keyboard.press('w');
  await card(page, 'Lava Rock, boulder').click();
  await field(page, 'Across').fill('-15');
  await field(page, 'Across').press('Enter');
  await card(page, 'Ohko Stone, low').click();
  await field(page, 'Across').fill('10');
  await field(page, 'Across').press('Enter');
  const { scale, at } = await frontView(page);
  const before = (await settled(page)).objects;
  const [a, b] = before.map((o) => at(o.position[0], o.position[1]));
  await page.keyboard.press('Escape');
  // The old drag handles take a frame to go, and would catch a click made sooner than a person can.
  await page.waitForTimeout(400);
  await page.mouse.click(a.x, a.y);
  await expect(page.getByRole('textbox', { name: 'Object name' })).toHaveValue('Lava Rock');
  await page.waitForTimeout(400);
  await page.keyboard.down('Shift');
  await page.mouse.click(b.x, b.y);
  await page.keyboard.up('Shift');
  await expect(page.getByText('2 objects selected')).toBeVisible();

  // The handles sit in the middle of both objects.
  const left = before[0].position[0] - 7.5;
  const right = before[1].position[0] + 7.5;
  const middle = at((left + right) / 2, 6);
  let after = before;
  for (const side of [50, -50]) {
    await page.mouse.move(middle.x + side, middle.y);
    await page.waitForTimeout(150);
    await page.mouse.down();
    await page.mouse.move(middle.x + side + 5 * scale, middle.y, { steps: 8 });
    await page.mouse.up();
    after = (await settled(page)).objects;
    if (after[0].position[0] !== before[0].position[0]) break;
  }
  const moved = after.map((o, i) => o.position[0] - before[i].position[0]);
  expect(moved[0]).toBeCloseTo(5, 0);
  expect(moved[1]).toBeCloseTo(moved[0], 5);
  await expect(page.getByText('2 objects selected')).toBeVisible();

  await page.keyboard.press('Control+g');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  const c = at(after[0].position[0], after[0].position[1]);
  await page.mouse.click(c.x, c.y);
  await expect(page.getByRole('textbox', { name: 'Group name' })).toHaveValue('Group');
  await page.mouse.dblclick(c.x, c.y);
  await expect(page.getByRole('textbox', { name: 'Object name' })).toHaveValue('Lava Rock');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+d');
  const { objects, groups } = await settled(page);
  expect([objects.length, groups.length]).toEqual([4, 2]);
  await page.keyboard.press('Control+Shift+g');
  expect((await settled(page)).groups).toHaveLength(1);
  await page.keyboard.press('Delete');
  expect((await settled(page)).objects).toHaveLength(2);
  expect(problems).toEqual([]);
});

test('selects several by tapping, without a keyboard', async ({ page }) => {
  await card(page, 'Lava Rock, small').click();
  await card(page, 'Ohko Stone, small').click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Select several' }).click();
  const list = page.getByRole('complementary', { name: 'Tank and objects' });
  await list.getByRole('button', { name: 'Lava Rock', exact: true }).click();
  await list.getByRole('button', { name: 'Ohko Stone', exact: true }).click();
  await page.getByRole('button', { name: 'Group', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Group name' })).toHaveValue('Group');
});

test('stacks stones, changes the layers, and keeps pieces apart', async ({ page }) => {
  await card(page, 'Dragon Stone, boulder').click();
  const { at } = await frontView(page);
  await dragCard(page, 'Ohko Stone, small', at(0, 5));
  await page.mouse.up();
  const rests = page.getByRole('combobox', { name: 'Rests on' });
  const shown = rests.locator('option:checked');
  await expect(shown).toHaveText('Dragon Stone');
  const names = async () => (await settled(page)).objects.map((o) => o.name);
  expect(await names()).toEqual(['Dragon Stone', 'Ohko Stone']);
  expect(Number(await field(page, 'Off floor').inputValue())).toBeGreaterThan(5);

  await page.getByRole('button', { name: 'Layer down' }).click();
  await expect(shown).toHaveText('Tank floor');
  await expect(field(page, 'Off floor')).toHaveValue('0');
  expect(await names()).toEqual(['Ohko Stone', 'Dragon Stone']);
  await rests.selectOption({ label: 'Dragon Stone' });
  await expect(shown).toHaveText('Dragon Stone');

  await page.getByRole('button', { name: 'Stack', exact: true }).click();
  await dragCard(page, 'Lava Rock, small', at(0, 5));
  await page.mouse.up();
  await expect(page.getByRole('textbox', { name: 'Object name' })).toHaveValue('Lava Rock');
  await expect(shown).toHaveText('Tank floor');
  expect(problems).toEqual([]);
});

test('fixes a plant to the spot pointed at, and moves it with its stone', async ({ page }) => {
  await card(page, 'Dragon Stone, tall').click();
  const { at, scale } = await frontView(page);
  await dragCard(page, 'Anubias, rosette', at(0, 9));
  await page.mouse.up();
  const shown = page.getByRole('combobox', { name: 'Rests on' }).locator('option:checked');
  await expect(shown).toHaveText('Dragon Stone');
  const height = async () => Number(await field(page, 'Off floor').inputValue());
  // On the face of the stone, not lifted to the top of it.
  expect(Math.abs((await height()) - 9)).toBeLessThan(1.5);

  // Dragged a little way up, it goes up by as much. Let it be drawn first.
  await settled(page);
  // On a leaf: there are gaps between them, through which the stone would be picked up.
  const from = at(1, 14);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - 4 * scale, { steps: 8 });
  await page.mouse.up();
  await expect(shown).toHaveText('Dragon Stone');
  expect(Math.abs((await height()) - 13)).toBeLessThan(1.5);
  const before = (await settled(page)).objects;

  await page.getByRole('button', { name: 'Dragon Stone', exact: true }).last().click();
  await field(page, 'Across').fill('12');
  await field(page, 'Across').press('Enter');
  const after = (await settled(page)).objects;
  expect(after[1].position[0] - before[1].position[0]).toBeCloseTo(12, 1);
  expect(after[1].position[1]).toBeCloseTo(before[1].position[1], 1);
  expect(problems).toEqual([]);
});

test('roots a plant in the ground in front of a stone, by drag and by click', async ({ page }) => {
  await card(page, 'Dragon Stone, tall').click();
  const { at } = await frontView(page);
  await dragCard(page, 'Rotala, green', at(0, 9));
  await page.mouse.up();
  // A click straight after a drag is ignored, so wait until the drop has been saved.
  const count = async () => (await saved(page)).objects.length;
  await expect.poll(count).toBe(2);
  await card(page, 'Monte Carlo, patch').click();
  await expect.poll(count).toBe(3);
  const { objects } = await saved(page);
  expect(objects.map((o) => o.attachedTo)).toEqual([undefined, 'ground', 'ground']);
  // Pointed at the stone, but it stands on the floor and not on top of it.
  expect(objects[1].position[0]).toBeCloseTo(0, 0);
  expect(objects[1].position[1]).toBeCloseTo(objects[1].dimensions[1] / 2, 0);
  await page.getByRole('button', { name: 'Rotala', exact: true }).last().click();
  const choices = page.getByRole('combobox', { name: 'Rests on' }).locator('option');
  await expect(choices).toHaveCount(1);
  expect(problems).toEqual([]);
});

test('weaves wood between stones by dragging, and lays it on top when asked', async ({ page }) => {
  await field(page, 'Height').fill('60');
  await field(page, 'Height').press('Enter');
  await card(page, 'Dragon Stone, tall').click();
  const { at, scale } = await frontView(page, { length: 60, height: 60, glass: 0.6 });
  await dragCard(page, 'Branch Wood, fork', at(0, 5));
  await page.mouse.up();
  await expect(page.getByRole('textbox', { name: 'Object name' })).toHaveValue('Branch Wood');
  await expect(field(page, 'Off floor')).toHaveValue('0');

  // Dragged from its thick end across the stone, it stays on the floor.
  await field(page, 'Across').fill('-8');
  await field(page, 'Across').press('Enter');
  const weaving = page.getByRole('button', { name: /^Weav/ });
  await expect(weaving).toHaveAttribute('aria-pressed', 'true');
  await expect(field(page, 'Off floor')).toHaveValue('0');
  await field(page, 'Off floor').fill('2');
  await field(page, 'Off floor').press('Enter');
  await expect(field(page, 'Off floor')).toHaveValue('2');
  await expect(weaving).toHaveAttribute('aria-pressed', 'true');

  await weaving.click();
  await expect(weaving).toHaveAttribute('aria-pressed', 'false');
  const shown = page.getByRole('combobox', { name: 'Rests on' }).locator('option:checked');
  await expect(shown).toHaveText('Dragon Stone');
  await weaving.click();
  await expect(field(page, 'Off floor')).toHaveValue('0');

  // Taken by a branch and dragged sideways in the front view.
  const wood = async () => (await settled(page)).objects.find((o) => o.assetId === 'branch-wood')!;
  const before = await wood();
  for (let up = 2; up < 14; up += 0.5) {
    const from = at(before.position[0] - 14, up);
    await page.mouse.move(from.x, from.y);
    await page.waitForTimeout(60);
    const cursor = await page.locator('canvas').evaluate((c) => (c as HTMLElement).style.cursor);
    if (cursor !== 'grab') continue;
    await page.mouse.down();
    await page.mouse.move(from.x + 6 * scale, from.y, { steps: 6 });
    await page.mouse.up();
    break;
  }
  const after = await wood();
  expect(after.position[0] - before.position[0]).toBeCloseTo(6, 0);
  expect(after.position[1]).toBeCloseTo(before.position[1], 1);
  expect(problems).toEqual([]);
});

/** How many pixels clearly differ between two pictures. A turn of a few degrees changes 40,000. */
async function changedPixels(a: Buffer, b: Buffer) {
  const [first, second] = await Promise.all(
    [a, b].map((image) => sharp(image).greyscale().raw().toBuffer()),
  );
  return first.reduce((count, v, i) => count + (Math.abs(v - second[i]) > 8 ? 1 : 0), 0);
}

test('leaves the camera alone when something is selected or moved', async ({ page }) => {
  await card(page, 'Lava Rock, small').click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1500);
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  // The tank alone, clear of the buttons drawn over the view.
  const clip = { x: box.x + 60, y: box.y + 130, width: box.width - 120, height: box.height - 260 };
  const look = async () => {
    await page.mouse.move(box.x + 5, box.y + box.height / 2);
    // The camera glides to a stop after a drag, slowly without a graphics card.
    let last = await page.screenshot({ clip });
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(400);
      const next = await page.screenshot({ clip });
      if (next.equals(last)) return next;
      last = next;
    }
    throw new Error('The view never came to rest');
  };
  const start = await look();
  await page.mouse.move(box.x + 60, box.y + 640);
  await page.mouse.down();
  await page.mouse.move(box.x + 260, box.y + 640, { steps: 6 });
  await page.mouse.up();
  const turned = await look();
  expect(await changedPixels(turned, start)).toBeGreaterThan(10_000);

  await page.getByRole('button', { name: 'Lava Rock', exact: true }).last().click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  expect(await changedPixels(await look(), turned)).toBeLessThan(500);
  await page.keyboard.press('f');
  expect(await changedPixels(await look(), start)).toBeLessThan(500);
});

test('keeps the unseen direction still when dragging in the side view', async ({ page }) => {
  await card(page, 'Dragon Stone, boulder').click();
  await field(page, 'Across').fill('-15');
  await field(page, 'Across').press('Enter');
  await view(page, 'Side').click();
  await page.waitForTimeout(500);
  const box = (await page.locator('canvas').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const scale = Math.min(box.width / 46.8, box.height / 55.6);
  await page.mouse.move(x, y + 12 * scale);
  await page.mouse.down();
  await page.mouse.move(x + 5 * scale, y + 12 * scale, { steps: 8 });
  await page.mouse.up();
  const [stone] = (await settled(page)).objects;
  expect(stone.position[0]).toBeCloseTo(-15, 5);
  expect(stone.position[2]).toBeCloseTo(-5, 0);
});

test('drags a piece without selecting it first, turns it on the way, and cancels', async ({
  page,
}) => {
  await card(page, 'Lava Rock, boulder').click();
  await page.keyboard.press('Escape');
  const { at, scale } = await frontView(page);
  const start = at(0, 6);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 10 * scale, start.y - 40, { steps: 8 });
  await page.mouse.wheel(0, 100);
  await page.mouse.up();
  await expect(page.getByRole('textbox', { name: 'Object name' })).toHaveValue('Lava Rock');
  const moved = (await settled(page)).objects[0];
  expect(moved.position[0]).toBeCloseTo(10, 0);
  expect(moved.rotation[1]).toBeCloseTo(15, 0);
  await expect(field(page, 'Off floor')).toHaveValue('0');

  const next = at(10, 6);
  await page.mouse.move(next.x, next.y);
  await page.mouse.down();
  await page.mouse.move(next.x - 20 * scale, next.y, { steps: 8 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect((await settled(page)).objects[0]).toEqual(moved);
  // The whole first drag, turn included, is one step.
  await page.keyboard.press('Control+z');
  await expect(field(page, 'Across')).toHaveValue('0');
  await expect(field(page, 'Turn')).toHaveValue('0');
  expect(problems).toEqual([]);
});

test('drags a piece on to another in the 3D view, and off again', async ({ page }) => {
  await card(page, 'Ohko Stone, slab').click();
  await card(page, 'Lava Rock, small').click();
  await field(page, 'Forward').fill('99');
  await field(page, 'Forward').press('Enter');
  const shown = page.getByRole('combobox', { name: 'Rests on' }).locator('option:checked');
  await expect(shown).toHaveText('Tank floor');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1500);
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  // Find the pieces on screen by where a click selects them.
  const find = async (name: string) => {
    for (let y = 0.8; y > 0.45; y -= 0.03)
      for (let x = 0.4; x < 0.62; x += 0.03) {
        await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
        const input = page.getByRole('textbox', { name: 'Object name' });
        if ((await input.count()) && (await input.inputValue()) === name)
          return { x: box.x + box.width * x, y: box.y + box.height * y };
      }
    throw new Error(`${name} is not on screen`);
  };
  const rock = await find('Lava Rock');
  const slab = await find('Ohko Stone');
  await page.mouse.move(rock.x, rock.y);
  await page.mouse.down();
  await page.mouse.move(slab.x, slab.y - 25, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByRole('textbox', { name: 'Object name' })).toHaveValue('Lava Rock');
  await expect(shown).toHaveText('Ohko Stone');
  await page.keyboard.press('Control+z');
  await expect(shown).toHaveText('Tank floor');
  expect(problems).toEqual([]);
});

test('works from the keyboard and the quick bar', async ({ page }) => {
  await card(page, 'Lava Rock, boulder').click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(field(page, 'Across')).toHaveValue('-4');
  await page.keyboard.press('ArrowUp');
  await expect(field(page, 'Forward')).toHaveValue('-1');
  await page.keyboard.press('.');
  await expect(field(page, 'Turn')).toHaveValue('15');
  await page.keyboard.press('x');
  const bar = page.getByRole('toolbar', { name: 'Selected piece' });
  await bar.getByRole('button', { name: 'Bigger (+)' }).click();
  await expect(field(page, 'Size')).toHaveValue('110');
  await bar.getByRole('button', { name: 'Copy (Ctrl+D)' }).click();
  const { objects } = await settled(page);
  expect(objects.map((o) => o.assetId)).toEqual(['lava-rock-tall', 'lava-rock-tall']);
  await bar.getByRole('button', { name: 'Remove (Del)' }).click();
  await expect(page.getByText('Drag any piece to move it')).toBeVisible();
  expect(problems).toEqual([]);
});

test('lays sloped soil with a sand path, and drags pieces over it', async ({ page }) => {
  const material = page.getByRole('combobox', { name: 'Material', exact: true });
  await material.selectOption('dark-aqua-soil');
  await field(page, 'Front depth').fill('3');
  await field(page, 'Front depth').press('Enter');
  await field(page, 'Back depth').fill('9');
  await field(page, 'Back depth').press('Enter');
  await page.getByRole('checkbox', { name: 'Path from front to back' }).check();
  await expect(page.locator('dt:text("Path material needed") + dd')).toHaveText(/^[\d.]+ L$/);

  const { at } = await frontView(page);
  await dragCard(page, 'Dragon Stone, small', at(-18, 12));
  await page.mouse.up();
  await expect(page.getByRole('combobox', { name: 'Rests on' })).toHaveValue('floor');
  let design = await settled(page);
  expect(design.aquarium.substrate).toMatchObject({ front: 3, back: 9 });
  expect(design.objects[0].position[0]).toBeCloseTo(-18, 0);
  const height = design.objects[0].position[1];

  // Dragged up the screen in the 3D view, it goes back and climbs the slope.
  await view(page, '3D').click();
  await page.waitForTimeout(500);
  await field(page, 'Forward').fill('-8');
  await field(page, 'Forward').press('Enter');
  design = await settled(page);
  expect(design.objects[0].position[1]).toBeGreaterThan(height + 1);

  await page.keyboard.press('Escape');
  await page.locator('canvas').click({ position: { x: 8, y: 8 } });
  await material.selectOption('');
  design = await settled(page);
  expect(design.aquarium.substrate).toBeUndefined();
  expect(design.objects[0].position[1]).toBeLessThan(height);
  expect(problems).toEqual([]);
});

test('plays a film of the tank without changing it', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Cinematic' });
  await expect(button).toBeDisabled();
  await card(page, 'Dragon Stone, tall').click();
  const before = (await settled(page)).objects;
  await button.click();
  const film = page.getByRole('dialog', { name: 'Cinematic view' });
  const picture = film.locator('canvas');
  await expect(film.getByText('1 of ')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(film.getByText('2 of ')).toBeVisible();

  await page.waitForTimeout(1500);
  await page.keyboard.press('Space');
  await expect(film.getByRole('button', { name: 'Play' })).toBeVisible();
  await page.waitForTimeout(300);
  const paused = await picture.screenshot();
  await page.waitForTimeout(500);
  expect((await picture.screenshot()).equals(paused)).toBe(true);
  await film.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(700);
  expect((await picture.screenshot()).equals(paused)).toBe(false);

  // The stone is still selected in the editor behind, where these would remove or turn it.
  await picture.click();
  await page.keyboard.press('Delete');
  await page.keyboard.press('.');
  await page.keyboard.press('Escape');
  await expect(film).toBeHidden();
  expect((await saved(page)).objects).toEqual(before);
  expect(problems).toEqual([]);
});

test('changes the background, keeps it after a reload, and undoes it', async ({ page }) => {
  const swatches = page.getByRole('group', { name: 'Background' });
  await expect(swatches.getByRole('button', { name: 'Misty green' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const canvas = page.locator('canvas');
  const before = await canvas.screenshot();
  await swatches.getByRole('button', { name: 'Black' }).click();
  await expect.poll(async () => (await saved(page)).aquarium.background).toBe('black');
  expect((await canvas.screenshot()).equals(before)).toBe(false);
  await page.reload();
  await expect(swatches.getByRole('button', { name: 'Black' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await swatches.getByRole('button', { name: 'Deep blue' }).click();
  await page.keyboard.press('Control+z');
  await expect(swatches.getByRole('button', { name: 'Black' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(problems).toEqual([]);
});
