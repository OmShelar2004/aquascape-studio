'use client';
import { ArrowDownToLine, Copy, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NumberField } from '@/components/ui/number-field';
import { TextField } from '@/components/ui/text-field';
import { interior } from '@/engine/aquarium/aquarium';
import { extentsOf, fitsAquarium } from '@/engine/objects/objects';
import { useEditorStore } from '@/store/editor-store';
import type { Aquarium, SceneObject, Vec3 } from '@/types/design';
import { round } from '@/utils/units';

const withAxis = (v: Vec3, axis: number, value: number) =>
  v.map((old, i) => (i === axis ? value : old)) as Vec3;

export function Inspector({ object: o, aquarium }: { object: SceneObject; aquarium: Aquarium }) {
  const { placeObject, dropToFloor, renameObject, duplicate, remove } = useEditorStore.getState();
  const e = extentsOf(o);
  const space = interior(aquarium);
  const [x, y, z] = o.position;
  const offFloor = y + e.min[1];
  const size = e.max.map((v, i) => round(v - e.min[i]));
  const gaps: [string, number][] = [
    ['Left glass', x + e.min[0] - space.min[0]],
    ['Right glass', space.max[0] - (x + e.max[0])],
    ['Front glass', space.max[2] - (z + e.max[2])],
    ['Back glass', z + e.min[2] - space.min[2]],
  ];

  return (
    <div className="grid gap-5">
      <TextField
        label="Object name"
        value={o.name}
        onCommit={(name) => renameObject(o.id, name)}
        className="-mx-2 font-display text-xl"
      />
      {o.locked && <p className="-mt-3 text-sm text-ochre">Locked. Unlock it above to edit.</p>}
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

      <div>
        <h3 className="mb-2 text-sm font-semibold">To place it in the real tank</h3>
        <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
          <dt className="text-lichen">Space it takes up</dt>
          <dd className="text-right">{size.join(' × ')} cm</dd>
          {gaps.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-lichen">{label}</dt>
              <dd className="text-right">{round(value)} cm</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button disabled={o.locked || offFloor < 0.05} onClick={() => dropToFloor(o.id)}>
          <ArrowDownToLine size={15} aria-hidden /> Set on floor
        </Button>
        <Button onClick={() => duplicate(o.id)}>
          <Copy size={15} aria-hidden /> Duplicate
        </Button>
        <Button look="danger" disabled={o.locked} onClick={() => remove(o.id)}>
          <Trash2 size={15} aria-hidden /> Delete
        </Button>
      </div>
    </div>
  );
}
