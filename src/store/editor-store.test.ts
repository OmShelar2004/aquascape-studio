import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultAquarium } from '@/engine/aquarium/aquarium';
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
    state().setLocked(id, true);
    state().placeObject(id, { position: [10, 10, 0] });
    state().remove(id);
    expect(first().position).toEqual(position);
    state().setVisible(id, false);
    expect(first().visible).toBe(false);
    state().setLocked(id, false);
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
    expect(state().selectedId).toBe(id);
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

  it('does not place layer materials as objects', () => {
    state().addAsset('aquasoil');
    expect(state().document!.objects).toHaveLength(0);
  });
});

describe('saving', () => {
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
