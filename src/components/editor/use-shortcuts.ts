import { useEffect } from 'react';
import { useEditorStore } from '@/store/editor-store';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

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
        else if (key === 'd' && s.selectedId) {
          const id = s.selectedId;
          run(() => s.duplicate(id));
        }
        return;
      }
      if (event.altKey) return;
      if (key === 'w') s.setTool('move');
      else if (key === 'e') s.setTool('turn');
      else if (key === 'r') s.setTool('resize');
      else if (key === 'f') s.setView(s.view);
      else if (key === 'escape') s.select(null);
      else if ((key === 'delete' || key === 'backspace') && s.selectedId) {
        const id = s.selectedId;
        run(() => s.remove(id));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
