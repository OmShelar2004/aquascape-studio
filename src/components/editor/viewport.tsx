'use client';
import { Hand, Layers, Move3d, Rotate3d, Scaling, SquareDashed } from 'lucide-react';
import { Button, IconButton } from '@/components/ui/button';
import { LazyTankCanvas } from '@/editor/3d/lazy-tank-canvas';
import { getAsset } from '@/assets/catalogue';
import { useModelStatus } from '@/store/model-status';
import { useEditorStore, type CameraView, type Tool } from '@/store/editor-store';
import { QuickBar } from './quick-bar';
import type { DesignDocument } from '@/types/design';

const views: { id: CameraView; label: string }[] = [
  { id: 'perspective', label: '3D' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
];
const tools: { id: Tool; label: string; Icon: typeof Move3d }[] = [
  { id: 'grab', label: 'Drag pieces (V)', Icon: Hand },
  { id: 'move', label: 'Move with handles (W)', Icon: Move3d },
  { id: 'turn', label: 'Turn with handles (E)', Icon: Rotate3d },
  { id: 'resize', label: 'Resize with handles (R)', Icon: Scaling },
];
const bar = 'pointer-events-auto flex rounded-sm border border-line bg-peat/85 p-0.5';

function FailedModels() {
  const failed = useModelStatus((s) => s.failed);
  if (failed.length === 0) return null;
  const names = [...new Set(failed.map((id) => getAsset(id)?.name ?? id))].join(', ');
  return (
    <div
      role="alert"
      className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-3 rounded-sm border border-rust bg-peat p-2 pl-3 text-sm"
    >
      <p>Couldn’t download: {names}. Boxes show their size, and your design is safe.</p>
      <Button
        className="shrink-0"
        onClick={() => void import('@/editor/3d/model').then((m) => m.retryFailedModels())}
      >
        Try again
      </Button>
    </div>
  );
}

export function Viewport({ design }: { design: DesignDocument }) {
  const { view, viewRequest, tool, selectedIds, stacking } = useEditorStore();
  const { setView, setTool, pick, setStacking } = useEditorStore.getState();
  return (
    <section aria-label="Aquarium" className="room relative min-h-0 min-w-0">
      <LazyTankCanvas
        document={design}
        view={view}
        viewRequest={viewRequest}
        selectedIds={selectedIds}
        onPick={pick}
      />
      <div className="pointer-events-none absolute inset-x-3 bottom-3 grid gap-2">
        <FailedModels />
        <QuickBar design={design} />
      </div>
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap justify-between gap-2">
        <div role="group" aria-label="Tool" className={bar}>
          {tools.map(({ id, label, Icon }) => (
            <IconButton key={id} label={label} pressed={tool === id} onClick={() => setTool(id)}>
              <Icon size={18} />
            </IconButton>
          ))}
          <button
            type="button"
            aria-pressed={stacking}
            title={
              stacking
                ? 'On: a piece moved on to another climbs on top of it'
                : 'Off: pieces are kept beside each other'
            }
            onClick={() => setStacking(!stacking)}
            className="ml-0.5 flex h-9 items-center gap-1.5 rounded-sm border-l border-line px-2.5 text-sm hover:bg-fern aria-pressed:bg-moss aria-pressed:text-peat"
          >
            <Layers size={17} aria-hidden />
            <span className="max-sm:sr-only">Stack</span>
          </button>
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
