import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultAquarium } from '@/engine/aquarium/aquarium';
import { rootOf } from '@/engine/objects/attaching';
import { heightAboveFloor } from '@/engine/objects/objects';
import { createBrowserProjects } from '@/storage/browser-projects';
import type { DesignDocument } from '@/types/design';
import { useEditorStore } from './editor-store';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  key = (i: number) => [...this.map.keys()][i] ?? null;
  getItem = (k: string) => this.map.get(k) ?? null;
  setItem = (k: string, v: string) => void this.map.set(k, v);
  removeItem = (k: string) => void this.map.delete(k);
  clear = () => this.map.clear();
}

const blank = (name: string): DesignDocument => ({
  version: 1,
  name,
  aquarium: defaultAquarium,
  objects: [],
  groups: [],
});

let storage: MemoryStorage;
const state = () => useEditorStore.getState();
const first = () => state().document!.objects[0];

beforeEach(async () => {
  storage = new MemoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
  const repo = createBrowserProjects(() => storage);
  await repo.save('a', blank('Tank A'));
  await repo.save('b', blank('Tank B'));
  await state().open('a');
});

describe('editing', () => {
  it('can unlock a locked object, and refuses to move or delete it while locked', () => {
    state().addAsset('dragon-stone');
    const { id, position } = first();
    state().setLocked([id], true);
    state().placeObject(id, { position: [10, 10, 0] });
    state().remove([id]);
    expect(first().position).toEqual(position);
    state().setVisible([id], false);
    expect(first().visible).toBe(false);
    state().setLocked([id], false);
    state().placeObject(id, { position: [10, 10, 0] });
    expect(first().position[0]).toBe(10);
  });

  it('records a whole drag as one undo step', () => {
    state().addAsset('ohko-stone');
    const { id, position } = first();
    const before = state().history.past.length;
    state().beginGesture();
    for (let x = 0; x < 200; x++) state().placeObject(id, { position: [x / 20, 10, 0] });
    state().endGesture();
    expect(state().history.past.length).toBe(before + 1);
    state().undo();
    expect(first().position).toEqual(position);
    expect(state().selectedIds).toEqual([id]);
    state().redo();
    expect(first().position[0]).toBeCloseTo(9.95);
  });

  it('adds nothing to history when a drag or edit changes nothing', () => {
    const before = state().history.past.length;
    state().beginGesture();
    state().endGesture();
    state().setAquarium({ length: defaultAquarium.length });
    state().renameDesign('   ');
    expect(state().history.past.length).toBe(before);
  });

  it('pulls objects back inside when the tank shrinks', () => {
    state().addAsset('ohko-stone');
    state().placeObject(first().id, { position: [500, 5, 0] });
    const far = first().position[0];
    state().setAquarium({ length: 40 });
    expect(first().position[0]).toBeLessThan(far - 8);
  });

  it('stands clicked pieces beside each other while there is floor for them', () => {
    for (const id of ['dragon-stone', 'spider-wood', 'anubias']) state().addAsset(id);
    for (const o of state().document!.objects) expect(heightAboveFloor(o), o.name).toBeCloseTo(0);
  });

  it('swaps a piece for another shape in the same place, and takes back a cancelled drag', () => {
    state().addAsset('lava-rock');
    const before = first();
    expect(state().swapShape(before.id, 'lava-rock-tall')).toBe(true);
    expect(first()).toMatchObject({ id: before.id, dimensions: [12, 18, 11] });
    expect(first().position[0]).toBeCloseTo(before.position[0]);
    expect(heightAboveFloor(first())).toBeCloseTo(0);
    const document = state().document;
    state().beginGesture();
    state().transform([before.id], { move: [9, 0, 0], turn: 30 });
    state().cancelGesture();
    expect(state().document).toBe(document);
  });

  it('roots a clicked plant, and keeps the root of a fixed one when its shape is swapped', () => {
    state().addAsset('dragon-stone');
    state().addAsset('rotala');
    expect(state().document!.objects[1].attachedTo).toBe('ground');
    expect(heightAboveFloor(state().document!.objects[1])).toBeCloseTo(0, 3);
    state().addAsset('anubias');
    const { id } = state().document!.objects[2];
    expect(state().attach(id, first().id, [first().position[0], 10, 4])).toBe(true);
    const root = rootOf(state().document!.objects[2]);
    expect(state().swapShape(id, 'anubias-tall')).toBe(true);
    const swapped = state().document!.objects[2];
    expect(swapped.attachedTo).toBe(first().id);
    rootOf(swapped).forEach((v, i) => expect(v).toBeCloseTo(root[i], 4));
  });

  it('ignores assets it does not know', () => {
    state().addAsset('moon-rock');
    expect(state().document!.objects).toHaveLength(0);
  });
});

describe('selecting and grouping', () => {
  const ids = () => state().document!.objects.map((o) => o.id);
  const spacing = () => {
    const [a, b] = state().document!.objects;
    return a.position.map((v, i) => v - b.position[i]);
  };
  beforeEach(() => {
    for (const id of ['lava-rock-small', 'lava-rock-small', 'ohko-stone-small'])
      state().addAsset(id);
  });

  it('adds to, takes from and clears a selection', () => {
    const [a, b] = ids();
    state().pick(a);
    state().pick(b, { add: true });
    expect(state().selectedIds).toEqual([a, b]);
    state().pick(null, { add: true });
    state().pick(a, { add: true });
    expect(state().selectedIds).toEqual([b]);
    state().pick(null);
    state().setSelectSeveral(true);
    state().pick(a);
    state().pick(b);
    expect(state().selectedIds).toEqual([a, b]);
  });

  it('picks a whole group, or one member alone', () => {
    const [a, b, c] = ids();
    state().group([a, b]);
    state().pick(b);
    expect(state().selectedIds).toEqual([a, b]);
    state().pick(b, { alone: true });
    expect(state().selectedIds).toEqual([b]);
    state().pick(c);
    expect(state().selectedIds).toEqual([c]);
  });

  it('moves a selection as one piece and one undo step, even against the glass', () => {
    const [a, b] = ids();
    const [before, steps] = [spacing(), state().history.past.length];
    state().beginGesture();
    for (let x = 0; x <= 400; x += 10) state().transform([a, b], { move: [x, 0, 0] });
    state().endGesture();
    spacing().forEach((v, i) => expect(v).toBeCloseTo(before[i], 6));
    expect(state().history.past.length).toBe(steps + 1);
  });

  it('leaves locked objects behind, and does not delete them', () => {
    const [a, b] = ids();
    state().setLocked([a], true);
    const { position } = first();
    state().transform([a, b], { move: [0, 5, 0] });
    expect(first().position).toEqual(position);
    expect(state().document!.objects[1].position[1]).toBeGreaterThan(5);
    state().remove([a, b]);
    expect(ids()).toHaveLength(2);
    expect(state().selectedIds).not.toContain(b);
  });

  it('dissolves a group once one member is left, and undo restores it', () => {
    const [a, b] = ids();
    state().group([a, b]);
    expect(state().document!.groups).toHaveLength(1);
    state().remove([b]);
    expect(state().document!.groups).toHaveLength(0);
    expect(first().groupId).toBeUndefined();
    state().undo();
    expect(first().groupId).toBe(state().document!.groups[0].id);
  });

  it('copies a whole group as a new group with the same arrangement', () => {
    const [a, b] = ids();
    state().group([a, b]);
    state().duplicate([a, b]);
    const { objects, groups } = state().document!;
    expect(groups.map((g) => g.name)).toEqual(['Group', 'Group 2']);
    const copies = objects.slice(-2);
    expect(state().selectedIds).toEqual(copies.map((o) => o.id));
    expect(copies.every((o) => o.groupId === groups[1].id)).toBe(true);
    copies[0].position.forEach((v, i) =>
      expect(v - copies[1].position[i]).toBeCloseTo(spacing()[i], 6),
    );
  });

  it('adds a layout as one undoable group, replacing all but locked objects', async () => {
    const [a] = ids();
    state().setLocked([a], true);
    const before = state().document;
    state().addLayout('iwagumi', { replace: true });
    const { objects, groups } = state().document!;
    expect(objects[0].id).toBe(a);
    expect(objects.slice(1).every((o) => o.groupId === groups[0].id)).toBe(true);
    expect(groups[0].name).toBe('Iwagumi');
    const edited = state().document;
    await state().save();
    await state().open('a');
    expect(state().document).toEqual(edited);
    state().addLayout('island', { replace: true });
    state().undo();
    expect(state().document).toEqual(edited);
    expect(before!.objects).toHaveLength(3);
  });
});

describe('saving', () => {
  it('opens designs saved before groups existed', async () => {
    const old: Partial<DesignDocument> = blank('Old');
    delete old.groups;
    storage.setItem('aquascape:project:old', JSON.stringify({ updatedAt: 'x', document: old }));
    await state().open('old');
    expect(state().document!.groups).toEqual([]);
  });

  it('keeps designs separate and reloads exactly what was saved', async () => {
    state().addAsset('spider-wood');
    expect(state().saveState).toBe('unsaved');
    const edited = state().document;
    await state().save();
    expect(state().saveState).toBe('saved');
    await state().open('b');
    expect(state().document!.objects).toHaveLength(0);
    expect(state().history.past).toHaveLength(0);
    await state().open('a');
    expect(state().document).toEqual(edited);
  });

  it('reports missing, damaged and full storage instead of failing silently', async () => {
    await state().open('nope');
    expect(state().loadState).toBe('missing');
    storage.setItem('aquascape:project:bad', '{"updatedAt":"x","document":{"version":1');
    await state().open('bad');
    expect(state().loadState).toBe('damaged');
    await state().open('a');
    state().addAsset('anubias');
    storage.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
    await state().save();
    expect(state().saveState).toBe('full');
  });

  it('imports the single design saved by the first version, once', async () => {
    storage.setItem('aquascape-demo-design', JSON.stringify(blank('Old tank')));
    const repo = createBrowserProjects(() => storage);
    expect((await repo.list()).map((p) => p.name)).toContain('Old tank');
    await repo.remove('imported-design');
    expect((await repo.list()).map((p) => p.name)).not.toContain('Old tank');
    expect(storage.getItem('aquascape-demo-design')).not.toBeNull();
  });
});
