'use client';
import { Copy, Group, Trash2, Ungroup } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { NumberField } from '@/components/ui/number-field';
import { TextField } from '@/components/ui/text-field';
import { groupMatching } from '@/engine/objects/groups';
import { boundsOf, centreOf, type Transform } from '@/engine/objects/together';
import { useEditorStore } from '@/store/editor-store';
import type { DesignDocument, SceneObject } from '@/types/design';
import { Measurements } from './measurements';

type Props = { design: DesignDocument; objects: SceneObject[] };

/** Details of several objects, which move, turn and resize as one piece. */
export function SelectionInspector({ design, objects }: Props) {
  const { transform, duplicate, remove, group, ungroup, renameGroup } = useEditorStore.getState();
  const [refused, setRefused] = useState(false);
  const ids = objects.map((o) => o.id);
  const own = groupMatching(design, ids);
  const movable = objects.filter((o) => !o.locked);
  const lockedCount = objects.length - movable.length;
  const stuck = movable.length === 0;
  const box = boundsOf(stuck ? objects : movable);
  const [x, , z] = centreOf(box);
  const change = (by: Transform) => setRefused(!transform(ids, by));

  return (
    <div className="grid gap-5">
      {own ? (
        <TextField
          key={own.id}
          label="Group name"
          value={own.name}
          onCommit={(name) => renameGroup(own.id, name)}
          className="-mx-2 font-display text-xl"
        />
      ) : (
        <h2 className="text-xl">{objects.length} objects selected</h2>
      )}
      {lockedCount > 0 && (
        <p className="-mt-3 text-sm text-ochre">
          {stuck
            ? 'All locked. Unlock them above to edit.'
            : `${lockedCount} locked, so ${lockedCount === 1 ? 'it stays' : 'they stay'} where ${lockedCount === 1 ? 'it is' : 'they are'}.`}
        </p>
      )}

      <fieldset disabled={stuck} className="grid gap-2">
        <legend className="mb-2 text-sm font-semibold">Move, turn and resize together</legend>
        <div className="grid grid-cols-3 gap-2">
          <NumberField
            label="Across"
            value={x}
            disabled={stuck}
            onCommit={(v) => change({ move: [v - x, 0, 0] })}
          />
          <NumberField
            label="Forward"
            value={z}
            disabled={stuck}
            onCommit={(v) => change({ move: [0, 0, v - z] })}
          />
          <NumberField
            label="Off floor"
            value={box.min[1]}
            disabled={stuck}
            onCommit={(v) => change({ move: [0, v - box.min[1], 0] })}
          />
          <NumberField
            label="Turn by"
            unit="°"
            step={5}
            value={0}
            disabled={stuck}
            onCommit={(turn) => change({ turn })}
          />
          <NumberField
            label="Resize to"
            unit="%"
            step={5}
            value={100}
            disabled={stuck}
            onCommit={(v) => change({ resize: v / 100 })}
          />
        </div>
        {refused ? (
          <p role="status" className="text-xs text-rust">
            That doesn’t fit in this tank. Make the arrangement smaller first.
          </p>
        ) : (
          <p className="text-xs text-lichen">
            Across and forward are measured from the tank centre to the middle of the arrangement.
          </p>
        )}
      </fieldset>

      <Measurements box={box} aquarium={design.aquarium} />

      <div className="flex flex-wrap gap-2">
        {!own && (
          <Button onClick={() => group(ids)}>
            <Group size={15} aria-hidden /> Group
          </Button>
        )}
        {objects.some((o) => o.groupId) && (
          <Button onClick={() => ungroup(ids)}>
            <Ungroup size={15} aria-hidden /> Ungroup
          </Button>
        )}
        <Button onClick={() => duplicate(ids)}>
          <Copy size={15} aria-hidden /> Duplicate
        </Button>
        <Button look="danger" disabled={stuck} onClick={() => remove(ids)}>
          <Trash2 size={15} aria-hidden /> Delete
        </Button>
      </div>
    </div>
  );
}
