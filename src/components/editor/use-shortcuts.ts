import { useEffect } from 'react';
import { assetCatalogue, getAsset } from '@/assets/catalogue';
import { SIZE_STEP, TURN_STEP, useEditorStore } from '@/store/editor-store';

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/** Tries the other shapes of the same stone or wood in turn, skipping any there's no room for. */
export function nextShape(id: string): boolean {
  const { document, swapShape } = useEditorStore.getState();
  const current = document?.objects.find((o) => o.id === id)?.assetId ?? '';
  const shapes = assetCatalogue.filter((a) => a.family === getAsset(current)?.family);
  const at = shapes.findIndex((a) => a.id === current);
  return [...shapes.slice(at + 1), ...shapes.slice(0, at)].some((a) => swapShape(id, a.id));
}

export function useShortcuts() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const s = useEditorStore.getState();
      const key = event.key.toLowerCase();
      const command = event.ctrlKey || event.metaKey;
      if (command && key === 's') {
        event.preventDefault();
        void s.save();
        return;
      }
      if (isTyping(event.target)) return;
      const run = (action: () => void) => {
        event.preventDefault();
        action();
      };
      if (command) {
        if (key === 'z') run(event.shiftKey ? s.redo : s.undo);
        else if (key === 'y') run(s.redo);
        else if (key === 'a') run(s.selectAll);
        else if (key === 'd') run(() => s.duplicate(s.selectedIds));
        else if (key === 'g')
          run(() => (event.shiftKey ? s.ungroup(s.selectedIds) : s.group(s.selectedIds)));
        return;
      }
      if (event.altKey) return;
      const [id] = s.selectedIds;
      if (id && (key === ',' || key === '<')) s.transform(s.selectedIds, { turn: -TURN_STEP });
      else if (id && (key === '.' || key === '>')) s.transform(s.selectedIds, { turn: TURN_STEP });
      else if (id && (key === '-' || key === '_'))
        s.transform(s.selectedIds, { resize: 1 / SIZE_STEP });
      else if (id && (key === '=' || key === '+'))
        s.transform(s.selectedIds, { resize: SIZE_STEP });
      else if (key === 'x' && s.selectedIds.length === 1) nextShape(id);
      else if (key === 'v') s.setTool('grab');
      else if (key === 'w') s.setTool('move');
      else if (key === 'e') s.setTool('turn');
      else if (key === 'r') s.setTool('resize');
      else if (key === 'f') s.setView(s.view);
      else if (key === 'escape') {
        s.setSelectSeveral(false);
        s.pick(null, { add: false });
      } else if (key === 'delete' || key === 'backspace') run(() => s.remove(s.selectedIds));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
