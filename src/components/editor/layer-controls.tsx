'use client';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { isRooted } from '@/engine/objects/attaching';
import { layersAt, restsOn } from '@/engine/objects/stacking';
import { useEditorStore } from '@/store/editor-store';
import type { Aquarium, SceneObject } from '@/types/design';

const FLOOR = 'floor';
const RAISED = 'raised';

/** Chooses what an object lies on, and its place among the pieces it overlaps. */
export function LayerControls({
  object: o,
  objects,
  aquarium,
}: {
  object: SceneObject;
  objects: SceneObject[];
  aquarium: Aquarium;
}) {
  const { putOn, moveLayer, pick } = useEditorStore.getState();
  const [refused, setRefused] = useState(false);
  const layers = layersAt(o.id, objects);
  const place = layers.findIndex((l) => l.id === o.id);
  const under = restsOn(o.id, objects, aquarium);
  const shift = (by: 1 | -1) => setRefused(!moveLayer(o.id, by));

  return (
    <fieldset disabled={o.locked} className="grid gap-2">
      <legend className="mb-2 text-sm font-semibold">Layers</legend>
      <label className="grid min-w-0 gap-1 text-xs text-lichen">
        Rests on
        <select
          value={o.raised ? RAISED : (under?.id ?? FLOOR)}
          disabled={o.locked}
          onChange={(e) =>
            setRefused(!putOn(o.id, e.target.value === FLOOR ? null : e.target.value))
          }
          className="h-9 w-full rounded-sm border border-line bg-peat px-2 text-sm text-bone disabled:opacity-50"
        >
          {o.raised && (
            <option value={RAISED} disabled>
              Nothing (held up)
            </option>
          )}
          <option value={FLOOR}>{aquarium.substrate ? 'Substrate' : 'Tank floor'}</option>
          {objects
            .filter((other) => !isRooted(o.assetId) && other.id !== o.id && !other.attachedTo)
            .map((other) => (
              <option key={other.id} value={other.id}>
                {other.name}
              </option>
            ))}
        </select>
      </label>
      {layers.length > 1 && (
        <>
          <ol aria-label="Layers here, top first" className="grid rounded-sm border border-line">
            {layers.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  aria-current={l.id === o.id || undefined}
                  onClick={() => pick(l.id, { alone: true })}
                  className="min-h-8 w-full truncate px-2 text-left text-sm text-lichen hover:text-bone aria-[current]:bg-fern aria-[current]:text-bone"
                >
                  {l.name}
                </button>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <Button disabled={o.locked || place === 0} onClick={() => shift(1)}>
              <ArrowUp size={15} aria-hidden /> Layer up
            </Button>
            <Button disabled={o.locked || place === layers.length - 1} onClick={() => shift(-1)}>
              <ArrowDown size={15} aria-hidden /> Layer down
            </Button>
          </div>
        </>
      )}
      {refused && (
        <p role="status" className="text-xs text-rust">
          No room for that: something would stick out of the tank or into a locked piece.
        </p>
      )}
    </fieldset>
  );
}
