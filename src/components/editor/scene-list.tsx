'use client';
import { ChevronDown, ChevronRight, Eye, EyeOff, Lock, LockOpen } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { IconButton } from '@/components/ui/button';
import { useEditorStore } from '@/store/editor-store';
import type { DesignDocument, ObjectGroup, SceneObject } from '@/types/design';

/** The hide and lock buttons for one object or a whole group. */
function Switches({ name, objects }: { name: string; objects: SceneObject[] }) {
  const { setVisible, setLocked } = useEditorStore.getState();
  const ids = objects.map((o) => o.id);
  const visible = objects.some((o) => o.visible);
  const locked = objects.every((o) => o.locked);
  return (
    <>
      <IconButton
        label={visible ? `Hide ${name}` : `Show ${name}`}
        onClick={() => setVisible(ids, !visible)}
        className="size-8! text-lichen"
      >
        {visible ? <Eye size={15} /> : <EyeOff size={15} />}
      </IconButton>
      <IconButton
        label={locked ? `Unlock ${name}` : `Lock ${name}`}
        onClick={() => setLocked(ids, !locked)}
        className={`size-8! ${locked ? 'text-ochre' : 'text-lichen'}`}
      >
        {locked ? <Lock size={15} /> : <LockOpen size={15} />}
      </IconButton>
    </>
  );
}

const nameClass = 'min-h-9 min-w-0 flex-1 truncate px-2 text-left text-sm';
const isAdding = (e: MouseEvent) => e.shiftKey || e.ctrlKey || e.metaKey;

function ObjectRow({ object: o }: { object: SceneObject }) {
  const selected = useEditorStore((s) => s.selectedIds.includes(o.id));
  const { pick } = useEditorStore.getState();
  return (
    <li className={`flex items-center rounded-sm ${selected ? 'bg-fern' : ''}`}>
      <button
        type="button"
        aria-pressed={selected}
        onClick={(e) => pick(o.id, { add: isAdding(e), alone: true })}
        className={`${nameClass} ${o.visible ? '' : 'text-lichen line-through'}`}
      >
        {o.name}
      </button>
      <Switches name={o.name} objects={[o]} />
    </li>
  );
}

function GroupRow({ group, members }: { group: ObjectGroup; members: SceneObject[] }) {
  const [open, setOpen] = useState(true);
  const selected = useEditorStore((s) => members.every((o) => s.selectedIds.includes(o.id)));
  const { pick } = useEditorStore.getState();
  return (
    <li>
      <div className={`flex items-center rounded-sm ${selected ? 'bg-fern' : ''}`}>
        <button
          type="button"
          aria-expanded={open}
          aria-label={`Objects in ${group.name}`}
          onClick={() => setOpen(!open)}
          className="grid h-9 w-7 shrink-0 place-items-center text-lichen hover:text-bone"
        >
          {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
        <button
          type="button"
          aria-pressed={selected}
          onClick={(e) => pick(members[0].id, { add: isAdding(e) })}
          className={`${nameClass} pl-0! font-semibold`}
        >
          {group.name} <span className="font-normal text-lichen">({members.length})</span>
        </button>
        <Switches name={group.name} objects={members} />
      </div>
      {open && (
        <ul className="ml-3 border-l border-line pl-2">
          {members.map((o) => (
            <ObjectRow key={o.id} object={o} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function SceneList({ design: { objects, groups } }: { design: DesignDocument }) {
  const selectSeveral = useEditorStore((s) => s.selectSeveral);
  const { setSelectSeveral } = useEditorStore.getState();
  const byId = new Map(groups.map((g) => [g.id, g]));
  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xl">In the tank</h2>
        {objects.length > 1 && (
          <button
            type="button"
            aria-pressed={selectSeveral}
            title="Or hold Shift while you click"
            onClick={() => setSelectSeveral(!selectSeveral)}
            className="min-h-8 rounded-sm border border-line px-2.5 text-sm hover:bg-fern aria-pressed:border-moss aria-pressed:bg-moss aria-pressed:text-peat"
          >
            Select several
          </button>
        )}
      </div>
      {objects.length === 0 ? (
        <p className="text-sm text-lichen">
          Empty tank. Pick a stone from the library, or start from a layout.
        </p>
      ) : (
        <ul className="-mx-2">
          {objects.map((o, i) => {
            const group = o.groupId ? byId.get(o.groupId) : undefined;
            if (!group) return <ObjectRow key={o.id} object={o} />;
            // A group is listed once, where its first member is.
            if (objects.findIndex((other) => other.groupId === group.id) !== i) return null;
            const members = objects.filter((other) => other.groupId === group.id);
            return <GroupRow key={group.id} group={group} members={members} />;
          })}
        </ul>
      )}
    </>
  );
}
