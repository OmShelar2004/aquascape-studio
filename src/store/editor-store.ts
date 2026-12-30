'use client';
import { create } from 'zustand';
import { getAsset } from '@/assets/catalogue';
import { resizeAquarium } from '@/engine/aquarium/aquarium';
import { turnAboutVertical } from '@/engine/aquarium/bounds';
import {
  emptyHistory,
  record,
  stepBack,
  stepForward,
  type History,
} from '@/engine/history/history';
import { buildLayout, getLayout, type LayoutOptions } from '@/engine/layouts/layouts';
import {
  attachedAt,
  followHosts,
  goesInGround,
  GROUND,
  inGround,
  rerooted,
} from '@/engine/objects/attaching';
import {
  duplicateObjects,
  groupObjects,
  tidyGroups,
  ungroupObjects,
  withGroup,
} from '@/engine/objects/groups';
import { createObject, place, type Placement } from '@/engine/objects/objects';
import {
  addToStack,
  bringToTop,
  findRoom,
  heldThere,
  meetsOthers,
  moveLayer,
  placeInStack,
  putOn,
  ridersOf,
  settle,
  settleIfPossible,
  setWoven,
  unlock,
} from '@/engine/objects/stacking';
import { refit, transformTogether, type Transform } from '@/engine/objects/together';
import { projects } from '@/storage/browser-projects';
import type { Aquarium, DesignDocument, SceneObject, Vec3 } from '@/types/design';

export type CameraView = 'perspective' | 'front' | 'top' | 'side';
/** `grab` drags pieces directly; the others show handles for exact changes along one direction. */
export type Tool = 'grab' | 'move' | 'turn' | 'resize';
export type LoadState = 'loading' | 'ready' | 'missing' | 'damaged' | 'unavailable';
export type SaveState = 'saved' | 'unsaved' | 'full' | 'unavailable';

/** What one press of a turn or size button does. */
export const TURN_STEP = 15;
export const SIZE_STEP = 1.1;

type EditorState = {
  projectId: string | null;
  loadState: LoadState;
  saveState: SaveState;
  document: DesignDocument | null;
  history: History<DesignDocument>;
  /** The document as it was when the current drag began; null when nothing is being dragged. */
  gestureStart: DesignDocument | null;
  selectedIds: string[];
  /** While on, each pick adds to the selection, for screens without a Shift key. */
  selectSeveral: boolean;
  /** Whether a piece moved on to another climbs on top of it, or is kept beside it. */
  stacking: boolean;
  view: CameraView;
  /** Bumped to ask the camera to return to its framing. */
  viewRequest: number;
  tool: Tool;

  open: (projectId: string) => Promise<void>;
  save: () => Promise<void>;

  setAquarium: (patch: Partial<Aquarium>) => void;
  renameDesign: (name: string) => void;
  addAsset: (assetId: string) => void;
  /** Adds an object that has already been positioned, as when one is dropped into the tank. */
  addObject: (object: SceneObject) => void;
  /** Adds a ready-made layout as one group. Replacing leaves locked objects where they are. */
  addLayout: (layoutId: string, options: LayoutOptions & { replace?: boolean }) => void;
  placeObject: (id: string, change: Placement) => void;
  /**
   * Moves, turns or resizes objects as one piece; locked ones stay behind. During a gesture the
   * change is measured from where the gesture began. Returns false if it can't fit in the tank.
   */
  transform: (ids: string[], change: Transform) => boolean;
  /**
   * Fixes a plant to a point on a piece, or roots it in the `ground`, after turning it by some
   * degrees about the vertical. Returns false if it can't go there.
   */
  attach: (id: string, to: string, point: Vec3, turn?: number) => boolean;
  /** Lets wood pass between other pieces, or lays it on top of them. False if it can't fit. */
  weave: (ids: string[], on: boolean) => boolean;
  /** Lets a raised object down on to whatever is under it. */
  lower: (id: string) => void;
  /** Puts an object directly on another, or on the floor. Returns false if it can't fit there. */
  putOn: (id: string, onId: string | null) => boolean;
  /** Moves an object one layer up or down among those it overlaps. */
  moveLayer: (id: string, by: 1 | -1) => boolean;
  renameObject: (id: string, name: string) => void;
  setVisible: (ids: string[], visible: boolean) => void;
  setLocked: (ids: string[], locked: boolean) => void;
  duplicate: (ids: string[]) => void;
  remove: (ids: string[]) => void;
  group: (ids: string[]) => void;
  ungroup: (ids: string[]) => void;
  renameGroup: (groupId: string, name: string) => void;

  /** Changes a piece to another model, keeping its place, angle and size. */
  swapShape: (id: string, assetId: string) => boolean;

  beginGesture: () => void;
  /** Puts everything back as it was when the gesture began. */
  cancelGesture: () => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;

  /**
   * Selects an object and its whole group, or nothing. `add` puts it in or takes it out of the
   * selection; `alone` leaves the rest of its group out.
   */
  pick: (id: string | null, how?: { add?: boolean; alone?: boolean }) => void;
  selectAll: () => void;
  setSelectSeveral: (on: boolean) => void;
  setStacking: (on: boolean) => void;
  setView: (view: CameraView) => void;
  setTool: (tool: Tool) => void;
};

const isSamePlacement = (a: SceneObject, b: SceneObject) =>
  a === b ||
  (a.id === b.id &&
    a.assetId === b.assetId &&
    a.raised === b.raised &&
    a.attachedTo === b.attachedTo &&
    a.lift === b.lift &&
    (['position', 'rotation', 'scale'] as const).every((key) =>
      a[key].every((v, i) => Math.abs(v - b[key][i]) < 1e-6),
    ));

export const useEditorStore = create<EditorState>((set, get) => {
  /** Applies one user edit. Inside a gesture, edits build up into a single undo step. */
  const edit = (change: (document: DesignDocument) => DesignDocument) => {
    const { document, history, gestureStart } = get();
    if (!document) return;
    const changed = tidyGroups(change(document));
    const objects =
      changed.objects === document.objects
        ? changed.objects
        : settle(changed.objects, changed.aquarium);
    const next = objects === changed.objects ? changed : { ...changed, objects };
    if (next === document) return;
    set({
      document: next,
      saveState: 'unsaved',
      history: gestureStart ? history : record(history, document),
    });
  };

  const editObject = (id: string, change: (o: SceneObject, d: DesignDocument) => SceneObject) =>
    edit((document) => {
      const object = document.objects.find((o) => o.id === id);
      if (!object) return document;
      const next = change(object, document);
      if (next === object) return document;
      return { ...document, objects: document.objects.map((o) => (o.id === id ? next : o)) };
    });

  const editEach = (ids: string[], change: (o: SceneObject) => SceneObject) =>
    edit((document) => {
      const objects = document.objects.map((o) => (ids.includes(o.id) ? change(o) : o));
      return objects.some((o, i) => o !== document.objects[i])
        ? { ...document, objects }
        : document;
    });

  /** Replaces the objects with a rearrangement of them. False if it was refused. */
  const rearrange = (
    change: (objects: SceneObject[], d: DesignDocument) => SceneObject[] | null,
  ) => {
    const { document, gestureStart } = get();
    if (!document) return false;
    // Within a drag, work from where it began, so what was only passed over goes back to its place.
    const before = (gestureStart ?? document).objects;
    const after = change(before, document);
    if (!after) return false;
    const isSame =
      after.length === document.objects.length &&
      after.every((o, i) => isSamePlacement(o, document.objects[i]));
    if (!isSame) edit((d) => ({ ...d, objects: after }));
    return true;
  };

  const keepSelection = (document: DesignDocument) =>
    get().selectedIds.filter((id) => document.objects.some((o) => o.id === id));

  return {
    projectId: null,
    loadState: 'loading',
    saveState: 'saved',
    document: null,
    history: emptyHistory(),
    gestureStart: null,
    selectedIds: [],
    selectSeveral: false,
    stacking: true,
    view: 'perspective',
    viewRequest: 0,
    tool: 'grab',

    open: async (projectId) => {
      set({
        projectId,
        loadState: 'loading',
        saveState: 'saved',
        document: null,
        history: emptyHistory(),
        gestureStart: null,
        selectedIds: [],
        selectSeveral: false,
        view: 'perspective',
        tool: 'grab',
      });
      const result = await projects.load(projectId);
      if (get().projectId !== projectId) return;
      if (!result.ok) return set({ loadState: result.reason });
      // Re-fit on load: older saves could hold objects outside the glass.
      const { document } = result;
      const aquarium = resizeAquarium(document.aquarium, {});
      const objects = document.objects.map((o) => place(o, { position: o.position }, aquarium));
      set({
        loadState: 'ready',
        document: tidyGroups({ ...document, aquarium, objects: settle(objects, aquarium) }),
      });
    },

    save: async () => {
      const { projectId, document } = get();
      if (!projectId || !document) return;
      const result = await projects.save(projectId, document);
      if (get().projectId !== projectId) return;
      if (!result.ok) set({ saveState: result.reason });
      else if (get().document === document) set({ saveState: 'saved' });
    },

    setAquarium: (patch) =>
      edit((d) => {
        const aquarium = resizeAquarium(d.aquarium, patch);
        if (JSON.stringify(aquarium) === JSON.stringify(d.aquarium)) return d;
        const objects = settle(refit(d.objects, aquarium), aquarium);
        return { ...d, aquarium, objects: followHosts(d.objects, objects, aquarium) };
      }),

    renameDesign: (name) => {
      const trimmed = name.trim();
      edit((d) => (trimmed && trimmed !== d.name ? { ...d, name: trimmed } : d));
    },

    addAsset: (assetId) => {
      const { document } = get();
      const object = document && createObject(assetId, document.objects, document.aquarium);
      if (!object) return;
      // Nobody chose a spot, so only stack it if there's no floor for it either way round.
      const { objects, aquarium } = document;
      const sideways = place(object, { rotation: [0, 90, 0] }, aquarium);
      const placed =
        findRoom(object, objects, aquarium) ?? findRoom(sideways, objects, aquarium) ?? object;
      get().addObject(goesInGround(placed) ? inGround(placed) : placed);
    },

    addObject: (object) => {
      const { stacking } = get();
      edit((d) => ({
        ...d,
        objects: addToStack(object, d.objects, d.aquarium, stacking),
      }));
      set({ selectedIds: [object.id] });
    },

    addLayout: (layoutId, { replace = false, ...options }) => {
      const { document } = get();
      const layout = getLayout(layoutId);
      if (!document || !layout) return;
      const kept = replace ? document.objects.filter((o) => o.locked) : document.objects;
      const built = buildLayout(layout, options, document.aquarium, kept);
      if (built.length === 0) return;
      const ids = built.map((o) => o.id);
      edit((d) => groupObjects({ ...d, objects: [...kept, ...built] }, ids, layout.name));
      set({ selectedIds: ids });
    },

    placeObject: (id, change) =>
      void rearrange((objects, d) => placeInStack(objects, id, change, d.aquarium, get().stacking)),

    transform: (ids, change) =>
      rearrange((objects, { aquarium }) => {
        const chosen = objects.filter((o) => ids.includes(o.id) && !o.locked).map((o) => o.id);
        // Pieces standing on the arrangement travel with it, but aren't resized.
        const all = change.resize ? chosen : [...chosen, ...ridersOf(chosen, objects, aquarium)];
        const moved = transformTogether(
          objects.filter((o) => all.includes(o.id)),
          change,
          aquarium,
        );
        if (!moved) return null;
        const isVertical = Math.abs(change.move?.[1] ?? 0) > 1e-4;
        const byId = new Map(
          // Whichever of them end up with nothing underneath are the ones being held up.
          moved.map((o) => [o.id, isVertical ? heldThere(o, aquarium) : o]),
        );
        const after = objects.map((o) => byId.get(o.id) ?? o);
        if (!get().stacking && !change.resize && meetsOthers(objects, after, all)) return null;
        return settleIfPossible(objects, bringToTop(objects, after, all), aquarium);
      }),

    attach: (id, to, point, turn = 0) =>
      rearrange((objects, { aquarium }) => {
        const plant = objects.find((o) => o.id === id);
        if (!plant || plant.locked) return null;
        const turned = { ...plant, rotation: turnAboutVertical(plant.rotation, turn) };
        const next = attachedAt(turned, to, point, aquarium);
        return settleIfPossible(
          objects,
          objects.map((o) => (o === plant ? next : o)),
          aquarium,
        );
      }),
    weave: (ids, on) => rearrange((objects, d) => setWoven(objects, ids, on, d.aquarium)),
    lower: (id) => editObject(id, (o) => (o.locked || !o.raised ? o : { ...o, raised: false })),
    putOn: (id, onId) => rearrange((objects, d) => putOn(objects, id, onId, d.aquarium)),
    moveLayer: (id, by) => rearrange((objects, d) => moveLayer(objects, id, by, d.aquarium)),

    renameObject: (id, name) => {
      const trimmed = name.trim();
      editObject(id, (o) => (trimmed && trimmed !== o.name ? { ...o, name: trimmed } : o));
    },

    setVisible: (ids, visible) =>
      editEach(ids, (o) => (o.visible === visible ? o : { ...o, visible })),
    setLocked: (ids, locked) =>
      locked
        ? editEach(ids, (o) => (o.locked ? o : { ...o, locked }))
        : edit((d) => {
            const objects = unlock(d.objects, ids, d.aquarium);
            return objects.some((o, i) => o !== d.objects[i]) ? { ...d, objects } : d;
          }),

    duplicate: (ids) => {
      const { document } = get();
      if (!document) return;
      const { document: next, copies } = duplicateObjects(document, ids);
      if (copies.length === 0) return;
      edit(() => next);
      set({ selectedIds: copies });
    },

    remove: (ids) => {
      edit((d) => {
        const objects = d.objects.filter((o) => o.locked || !ids.includes(o.id));
        return objects.length === d.objects.length ? d : { ...d, objects };
      });
      const { document } = get();
      if (document) set({ selectedIds: keepSelection(document) });
    },

    group: (ids) => edit((d) => groupObjects(d, ids)),
    ungroup: (ids) => edit((d) => ungroupObjects(d, ids)),
    renameGroup: (groupId, name) => {
      const trimmed = name.trim();
      edit((d) => {
        const group = d.groups.find((g) => g.id === groupId);
        if (!group || !trimmed || group.name === trimmed) return d;
        const renamed = { ...group, name: trimmed };
        return { ...d, groups: d.groups.map((g) => (g === group ? renamed : g)) };
      });
    },

    swapShape: (id, assetId) =>
      rearrange((objects, { aquarium }) => {
        const asset = getAsset(assetId);
        const object = objects.find((o) => o.id === id);
        if (!asset || !object || object.locked) return null;
        const swapped: SceneObject = { ...object, assetId, dimensions: [...asset.dimensions] };
        const isFixed = object.attachedTo && object.attachedTo !== GROUND;
        const next = isFixed
          ? rerooted(object, swapped, aquarium)
          : place(swapped, { position: object.position }, aquarium);
        return settleIfPossible(
          objects,
          objects.map((o) => (o === object ? next : o)),
          aquarium,
        );
      }),

    cancelGesture: () => {
      const { gestureStart } = get();
      if (gestureStart) set({ document: gestureStart, gestureStart: null, saveState: 'unsaved' });
    },
    beginGesture: () => set({ gestureStart: get().document }),
    endGesture: () => {
      const { gestureStart, document, history } = get();
      set({
        gestureStart: null,
        history:
          gestureStart && gestureStart !== document ? record(history, gestureStart) : history,
      });
    },

    undo: () => {
      const { document, history, gestureStart } = get();
      if (!document || gestureStart) return;
      const step = stepBack(history, document);
      if (!step) return;
      set({
        document: step.present,
        history: step.history,
        saveState: 'unsaved',
        selectedIds: keepSelection(step.present),
      });
    },
    redo: () => {
      const { document, history, gestureStart } = get();
      if (!document || gestureStart) return;
      const step = stepForward(history, document);
      if (!step) return;
      set({
        document: step.present,
        history: step.history,
        saveState: 'unsaved',
        selectedIds: keepSelection(step.present),
      });
    },

    pick: (id, { add = false, alone = false } = {}) => {
      const { document, selectedIds, selectSeveral } = get();
      const adding = add || selectSeveral;
      if (!document || id === null) {
        // A stray tap on empty space shouldn't lose a selection being built up.
        if (!adding) set({ selectedIds: [] });
        return;
      }
      const picked = alone ? [id] : withGroup(document, id);
      if (!adding) return set({ selectedIds: picked });
      const rest = selectedIds.filter((s) => !picked.includes(s));
      const wasSelected = picked.every((p) => selectedIds.includes(p));
      set({ selectedIds: wasSelected ? rest : [...rest, ...picked] });
    },
    selectAll: () => set({ selectedIds: get().document?.objects.map((o) => o.id) ?? [] }),
    setSelectSeveral: (selectSeveral) => set({ selectSeveral }),
    setStacking: (stacking) => set({ stacking }),
    setView: (view) => set({ view, viewRequest: get().viewRequest + 1 }),
    setTool: (tool) => set({ tool }),
  };
});
