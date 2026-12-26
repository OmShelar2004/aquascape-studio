'use client';
import { create } from 'zustand';
import { resizeAquarium } from '@/engine/aquarium/aquarium';
import {
  emptyHistory,
  record,
  stepBack,
  stepForward,
  type History,
} from '@/engine/history/history';
import {
  createObject,
  duplicateObject,
  place,
  restOnFloor,
  type Placement,
} from '@/engine/objects/objects';
import { projects } from '@/storage/browser-projects';
import type { Aquarium, DesignDocument, SceneObject } from '@/types/design';

export type CameraView = 'perspective' | 'front' | 'top' | 'side';
export type Tool = 'move' | 'turn' | 'resize';
export type LoadState = 'loading' | 'ready' | 'missing' | 'damaged' | 'unavailable';
export type SaveState = 'saved' | 'unsaved' | 'full' | 'unavailable';

type EditorState = {
  projectId: string | null;
  loadState: LoadState;
  saveState: SaveState;
  document: DesignDocument | null;
  history: History<DesignDocument>;
  /** The document as it was when the current drag began; null when nothing is being dragged. */
  gestureStart: DesignDocument | null;
  selectedId: string | null;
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
  placeObject: (id: string, change: Placement) => void;
  dropToFloor: (id: string) => void;
  renameObject: (id: string, name: string) => void;
  setVisible: (id: string, visible: boolean) => void;
  setLocked: (id: string, locked: boolean) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;

  beginGesture: () => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;

  select: (id: string | null) => void;
  setView: (view: CameraView) => void;
  setTool: (tool: Tool) => void;
};

export const useEditorStore = create<EditorState>((set, get) => {
  /** Applies one user edit. Inside a gesture, edits build up into a single undo step. */
  const edit = (change: (document: DesignDocument) => DesignDocument) => {
    const { document, history, gestureStart } = get();
    if (!document) return;
    const next = change(document);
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

  const keepSelection = (document: DesignDocument) => {
    const { selectedId } = get();
    return document.objects.some((o) => o.id === selectedId) ? selectedId : null;
  };

  return {
    projectId: null,
    loadState: 'loading',
    saveState: 'saved',
    document: null,
    history: emptyHistory(),
    gestureStart: null,
    selectedId: null,
    view: 'perspective',
    viewRequest: 0,
    tool: 'move',

    open: async (projectId) => {
      set({
        projectId,
        loadState: 'loading',
        saveState: 'saved',
        document: null,
        history: emptyHistory(),
        gestureStart: null,
        selectedId: null,
        view: 'perspective',
        tool: 'move',
      });
      const result = await projects.load(projectId);
      if (get().projectId !== projectId) return;
      if (!result.ok) return set({ loadState: result.reason });
      // Re-fit on load: older saves could hold objects outside the glass.
      const { document } = result;
      const aquarium = resizeAquarium(document.aquarium, {});
      const objects = document.objects.map((o) => place(o, { position: o.position }, aquarium));
      set({ loadState: 'ready', document: { ...document, aquarium, objects } });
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
        const changed = (Object.keys(aquarium) as (keyof Aquarium)[]).some(
          (key) => aquarium[key] !== d.aquarium[key],
        );
        if (!changed) return d;
        return { ...d, aquarium, objects: d.objects.map((o) => place(o, {}, aquarium)) };
      }),

    renameDesign: (name) => {
      const trimmed = name.trim();
      edit((d) => (trimmed && trimmed !== d.name ? { ...d, name: trimmed } : d));
    },

    addAsset: (assetId) => {
      const { document } = get();
      const object = document && createObject(assetId, document.objects, document.aquarium);
      if (object) get().addObject(object);
    },

    addObject: (object) => {
      edit((d) => ({ ...d, objects: [...d.objects, object] }));
      set({ selectedId: object.id });
    },

    placeObject: (id, change) =>
      editObject(id, (o, d) => (o.locked ? o : place(o, change, d.aquarium))),

    dropToFloor: (id) => editObject(id, (o, d) => (o.locked ? o : restOnFloor(o, d.aquarium))),

    renameObject: (id, name) => {
      const trimmed = name.trim();
      editObject(id, (o) => (trimmed && trimmed !== o.name ? { ...o, name: trimmed } : o));
    },

    setVisible: (id, visible) => editObject(id, (o) => ({ ...o, visible })),
    setLocked: (id, locked) => editObject(id, (o) => ({ ...o, locked })),

    duplicate: (id) => {
      const { document } = get();
      const source = document?.objects.find((o) => o.id === id);
      if (!document || !source) return;
      const copy = duplicateObject(source, document.objects, document.aquarium);
      edit((d) => ({ ...d, objects: [...d.objects, copy] }));
      set({ selectedId: copy.id });
    },

    remove: (id) => {
      edit((d) => {
        const object = d.objects.find((o) => o.id === id);
        if (!object || object.locked) return d;
        return { ...d, objects: d.objects.filter((o) => o.id !== id) };
      });
      const { document } = get();
      if (document) set({ selectedId: keepSelection(document) });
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
        selectedId: keepSelection(step.present),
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
        selectedId: keepSelection(step.present),
      });
    },

    select: (selectedId) => set({ selectedId }),
    setView: (view) => set({ view, viewRequest: get().viewRequest + 1 }),
    setTool: (tool) => set({ tool }),
  };
});
