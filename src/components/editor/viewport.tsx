'use client';
import { Move3d, Rotate3d, Scaling, SquareDashed } from 'lucide-react';
import { IconButton } from '@/components/ui/button';
import { LazyTankCanvas } from '@/editor/3d/lazy-tank-canvas';
import { useEditorStore, type CameraView, type Tool } from '@/store/editor-store';
import type { DesignDocument } from '@/types/design';

const views: { id: CameraView; label: string }[] = [
  { id: 'perspective', label: '3D' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
];
const tools: { id: Tool; label: string; Icon: typeof Move3d }[] = [
  { id: 'move', label: 'Move (W)', Icon: Move3d },
  { id: 'turn', label: 'Turn (E)', Icon: Rotate3d },
  { id: 'resize', label: 'Resize (R)', Icon: Scaling },
];
const bar = 'pointer-events-auto flex rounded-sm border border-line bg-peat/85 p-0.5';

export function Viewport({ design }: { design: DesignDocument }) {
  const { view, viewRequest, tool, selectedId } = useEditorStore();
  const { setView, setTool, select } = useEditorStore.getState();
  return (
    <section aria-label="Aquarium" className="room relative min-h-0 min-w-0">
      <LazyTankCanvas
        document={design}
        view={view}
        viewRequest={viewRequest}
        selectedId={selectedId}
        onSelect={select}
      />
      <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-between gap-2">
        <div role="group" aria-label="Tool" className={bar}>
          {tools.map(({ id, label, Icon }) => (
            <IconButton key={id} label={label} pressed={tool === id} onClick={() => setTool(id)}>
              <Icon size={18} />
            </IconButton>
          ))}
        </div>
        <div role="group" aria-label="View" className={bar}>
          {views.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className="h-9 rounded-sm px-2.5 text-sm hover:bg-fern aria-pressed:bg-moss aria-pressed:text-peat sm:px-3"
            >
              {label}
            </button>
          ))}
          <IconButton label="Fit tank in view (F)" onClick={() => setView(view)}>
            <SquareDashed size={17} />
          </IconButton>
        </div>
      </div>
    </section>
  );
}
