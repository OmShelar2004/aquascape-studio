'use client';
import { ArrowDownToLine, Copy, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NumberField } from '@/components/ui/number-field';
import { TextField } from '@/components/ui/text-field';
import { interior } from '@/engine/aquarium/aquarium';
import { extentsOf, fitsAquarium } from '@/engine/objects/objects';
import { boundsOf } from '@/engine/objects/together';
import { useEditorStore } from '@/store/editor-store';
import type { Aquarium, SceneObject, Vec3 } from '@/types/design';
import { LayerControls } from './layer-controls';
import { Measurements } from './measurements';

const withAxis = (v: Vec3, axis: number, value: number) =>
  v.map((old, i) => (i === axis ? value : old)) as Vec3;

type Props = { object: SceneObject; objects: SceneObject[]; aquarium: Aquarium };

export function Inspector({ object: o, objects, aquarium }: Props) {
  const { placeObject, lower, renameObject, duplicate, remove } = useEditorStore.getState();
  const e = extentsOf(o);
  const [x, y, z] = o.position;
  const offFloor = y + e.min[1];

  return (
    <div className="grid gap-5">
      <TextField
        label="Object name"
        value={o.name}
        onCommit={(name) => renameObject(o.id, name)}
        className="-mx-2 font-display text-xl"
      />
      {o.locked && <p className="-mt-3 text-sm text-ochre">Locked. Unlock it above to edit.</p>}
      {fitsAquarium(o, aquarium) && y + e.max[1] > interior(aquarium).max[1] + 0.05 && (
        <p role="status" className="-mt-3 text-sm text-rust">
          Sticks out of the top of the tank. Move it, or make it smaller.
        </p>
      )}
      {!fitsAquarium(o, aquarium) && (
        <p role="status" className="-mt-3 text-sm text-rust">
          Too big for this tank. Make it smaller or turn it.
        </p>
      )}

      <fieldset disabled={o.locked} className="grid gap-2">
        <legend className="mb-2 text-sm font-semibold">Position</legend>
        <div className="grid grid-cols-3 gap-2">
          <NumberField
            label="Across"
            value={x}
            disabled={o.locked}
            onCommit={(v) => placeObject(o.id, { position: withAxis(o.position, 0, v) })}
          />
          <NumberField
            label="Forward"
            value={z}
            disabled={o.locked}
            onCommit={(v) => placeObject(o.id, { position: withAxis(o.position, 2, v) })}
          />
          <NumberField
            label="Off floor"
            value={offFloor}
            disabled={o.locked}
            onCommit={(v) => placeObject(o.id, { position: withAxis(o.position, 1, v - e.min[1]) })}
          />
        </div>
        <p className="text-xs text-lichen">Across and forward are measured from the tank centre.</p>
      </fieldset>

      <fieldset disabled={o.locked} className="grid gap-2">
        <legend className="mb-2 text-sm font-semibold">Angle and size</legend>
        <div className="grid grid-cols-3 gap-2">
          {(['Tip forward', 'Turn', 'Lean'] as const).map((label, axis) => (
            <NumberField
              key={label}
              label={label}
              unit="°"
              step={5}
              value={o.rotation[axis]}
              disabled={o.locked}
              onCommit={(v) => placeObject(o.id, { rotation: withAxis(o.rotation, axis, v) })}
            />
          ))}
          <NumberField
            label="Size"
            unit="%"
            step={5}
            value={o.scale[0] * 100}
            disabled={o.locked}
            onCommit={(v) => placeObject(o.id, { scale: [v / 100, v / 100, v / 100] })}
          />
        </div>
      </fieldset>

      <LayerControls object={o} objects={objects} aquarium={aquarium} />

      <Measurements box={boundsOf([o])} aquarium={aquarium} />

      <div className="flex flex-wrap gap-2">
        <Button disabled={o.locked || !o.raised} onClick={() => lower(o.id)}>
          <ArrowDownToLine size={15} aria-hidden /> Set down
        </Button>
        <Button onClick={() => duplicate([o.id])}>
          <Copy size={15} aria-hidden /> Duplicate
        </Button>
        <Button look="danger" disabled={o.locked} onClick={() => remove([o.id])}>
          <Trash2 size={15} aria-hidden /> Delete
        </Button>
      </div>
    </div>
  );
}
