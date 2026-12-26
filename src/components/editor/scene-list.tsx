'use client';
import { Eye, EyeOff, Lock, LockOpen } from 'lucide-react';
import { IconButton } from '@/components/ui/button';
import { useEditorStore } from '@/store/editor-store';
import type { SceneObject } from '@/types/design';

export function SceneList({ objects }: { objects: SceneObject[] }) {
  const selectedId = useEditorStore((s) => s.selectedId);
  const { select, setVisible, setLocked } = useEditorStore.getState();
  if (objects.length === 0)
    return (
      <p className="text-sm text-lichen">Empty tank. Pick a stone from the library to start.</p>
    );
  return (
    <ul className="-mx-2">
      {objects.map((o) => (
        <li
          key={o.id}
          className={`flex items-center rounded-sm ${o.id === selectedId ? 'bg-fern' : ''}`}
        >
          <button
            type="button"
            aria-pressed={o.id === selectedId}
            onClick={() => select(o.id)}
            className={`min-h-9 min-w-0 flex-1 truncate px-2 text-left text-sm ${o.visible ? '' : 'text-lichen line-through'}`}
          >
            {o.name}
          </button>
          <IconButton
            label={o.visible ? `Hide ${o.name}` : `Show ${o.name}`}
            onClick={() => setVisible(o.id, !o.visible)}
            className="size-8! text-lichen"
          >
            {o.visible ? <Eye size={15} /> : <EyeOff size={15} />}
          </IconButton>
          <IconButton
            label={o.locked ? `Unlock ${o.name}` : `Lock ${o.name}`}
            onClick={() => setLocked(o.id, !o.locked)}
            className={`size-8! ${o.locked ? 'text-ochre' : 'text-lichen'}`}
          >
            {o.locked ? <Lock size={15} /> : <LockOpen size={15} />}
          </IconButton>
        </li>
      ))}
    </ul>
  );
}
