'use client';
import {
  ChevronsDown,
  ChevronsUp,
  Copy,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Shapes,
  Spline,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { assetCatalogue, getAsset } from '@/assets/catalogue';
import { IconButton } from '@/components/ui/button';
import { canWeave, isWoven } from '@/engine/objects/attaching';
import { layersAt } from '@/engine/objects/stacking';
import { SIZE_STEP, TURN_STEP, useEditorStore } from '@/store/editor-store';
import type { DesignDocument } from '@/types/design';
import { nextShape } from './use-shortcuts';

const shell =
  'pointer-events-auto mx-auto flex w-fit max-w-full flex-wrap items-center justify-center rounded-sm border border-line bg-peat/90 p-0.5';

/** The things done most often to a piece, next to the tank instead of in the side panel. */
export function QuickBar({ design }: { design: DesignDocument }) {
  const selectedIds = useEditorStore((s) => s.selectedIds);
  if (design.objects.length === 0) return null;
  if (selectedIds.length === 0)
    return (
      <p className={`${shell} px-3! py-2! text-center text-sm text-lichen`}>
        Drag any piece to move it. Drag empty space to look around.
      </p>
    );
  return <Actions key={selectedIds.join()} design={design} ids={selectedIds} />;
}

function Actions({ design, ids }: { design: DesignDocument; ids: string[] }) {
  const { transform, weave, moveLayer, duplicate, remove } = useEditorStore.getState();
  const [refused, setRefused] = useState(false);
  const chosen = design.objects.filter((o) => ids.includes(o.id));
  const locked = chosen.every((o) => o.locked);
  const single = chosen.length === 1 ? chosen[0] : undefined;
  const family = single && getAsset(single.assetId)?.family;
  const shapes = assetCatalogue.filter((a) => a.family === family);
  const layers = single ? layersAt(single.id, design.objects) : [];
  const layer = layers.findIndex((o) => o.id === single?.id);
  const wood = chosen.filter((o) => canWeave(o) && !o.locked);
  const isWeaving = wood.length > 0 && wood.every(isWoven);
  const attempt = (done: boolean) => setRefused(!done);

  return (
    <div className="grid justify-items-center gap-1.5">
      {refused && (
        <p role="status" className={`${shell} px-3! py-1.5! text-sm text-rust`}>
          There’s no room for that here.
        </p>
      )}
      <div role="toolbar" aria-label="Selected piece" className={shell}>
        <IconButton
          label="Turn left (,)"
          disabled={locked}
          onClick={() => attempt(transform(ids, { turn: -TURN_STEP }))}
        >
          <RotateCw size={18} />
        </IconButton>
        <IconButton
          label="Turn right (.)"
          disabled={locked}
          onClick={() => attempt(transform(ids, { turn: TURN_STEP }))}
        >
          <RotateCcw size={18} />
        </IconButton>
        <IconButton
          label="Smaller (-)"
          disabled={locked}
          onClick={() => attempt(transform(ids, { resize: 1 / SIZE_STEP }))}
        >
          <Minus size={18} />
        </IconButton>
        <IconButton
          label="Bigger (+)"
          disabled={locked}
          onClick={() => attempt(transform(ids, { resize: SIZE_STEP }))}
        >
          <Plus size={18} />
        </IconButton>
        {shapes.length > 1 && (
          <IconButton
            label="Try another shape (X)"
            disabled={locked}
            onClick={() => single && attempt(nextShape(single.id))}
          >
            <Shapes size={18} />
          </IconButton>
        )}
        {wood.length > 0 && (
          <IconButton
            label={
              isWeaving
                ? 'Weaving between stones. Press to lay it on top of them'
                : 'Weave between stones'
            }
            pressed={isWeaving}
            onClick={() => attempt(weave(ids, !isWeaving))}
          >
            <Spline size={18} />
          </IconButton>
        )}
        {single && layers.length > 1 && (
          <>
            <IconButton
              label="Put under the piece below"
              disabled={locked || layer === layers.length - 1}
              onClick={() => attempt(moveLayer(single.id, -1))}
            >
              <ChevronsDown size={18} />
            </IconButton>
            <IconButton
              label="Put over the piece above"
              disabled={locked || layer === 0}
              onClick={() => attempt(moveLayer(single.id, 1))}
            >
              <ChevronsUp size={18} />
            </IconButton>
          </>
        )}
        <IconButton label="Copy (Ctrl+D)" onClick={() => duplicate(ids)}>
          <Copy size={17} />
        </IconButton>
        <IconButton
          label="Remove (Del)"
          disabled={locked}
          onClick={() => remove(ids)}
          className="text-rust"
        >
          <Trash2 size={17} />
        </IconButton>
      </div>
    </div>
  );
}
