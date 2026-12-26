import { useEffect } from 'react';
import { useEditorStore } from '@/store/editor-store';

const DELAY = 700;

/** Saves shortly after the last change, and straight away when the page is left. */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const saveNow = () => {
      clearTimeout(timer);
      if (useEditorStore.getState().saveState !== 'saved') void useEditorStore.getState().save();
    };
    const unsubscribe = useEditorStore.subscribe((state, previous) => {
      if (state.document === previous.document || state.saveState !== 'unsaved') return;
      clearTimeout(timer);
      timer = setTimeout(saveNow, DELAY);
    });
    window.addEventListener('pagehide', saveNow);
    return () => {
      unsubscribe();
      window.removeEventListener('pagehide', saveNow);
      saveNow();
    };
  }, []);
}
