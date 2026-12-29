'use client';
import { useMemo, useState } from 'react';
import { getOutline } from '@/assets/models';
import { interior } from '@/engine/aquarium/aquarium';
import { frontOutline } from '@/engine/aquarium/bounds';
import {
  buildLayout,
  layouts,
  stoneFamilies,
  woodFamilies,
  type Layout,
  type LayoutOptions,
} from '@/engine/layouts/layouts';
import { getSubstrateMaterial } from '@/assets/substrates';
import { useEditorStore } from '@/store/editor-store';
import type { Aquarium } from '@/types/design';

/** Front view of the layout as it would be built in this tank, drawn from the real outlines. */
function Sketch({ layout, options, aquarium }: SketchProps) {
  const shapes = useMemo(
    () =>
      buildLayout(layout, options, aquarium)
        .sort((a, b) => a.position[2] - b.position[2])
        .map((o) => ({
          isWood: o.category === 'driftwood',
          points: frontOutline(getOutline(o.assetId, o.dimensions), o.rotation, o.scale)
            .map(([x, y]) => `${(o.position[0] + x).toFixed(1)},${-(o.position[1] + y).toFixed(1)}`)
            .join(' '),
        })),
    [layout, options, aquarium],
  );
  const { min, max } = interior(aquarium);
  return (
    <svg
      viewBox={`${min[0]} ${-max[1]} ${max[0] - min[0]} ${max[1]}`}
      className="h-24 w-full rounded-xs bg-peat"
      aria-hidden
    >
      <rect
        x={min[0]}
        y={-aquarium.water}
        width={max[0] - min[0]}
        height={aquarium.water}
        className="fill-fern"
      />
      {aquarium.substrate && (
        <rect
          x={min[0]}
          y={-aquarium.substrate.back}
          width={max[0] - min[0]}
          height={aquarium.substrate.back}
          fill={getSubstrateMaterial(aquarium.substrate.material).colours[0]}
        />
      )}
      {shapes.map(({ points, isWood }, i) => (
        <polygon
          key={i}
          points={points}
          className={isWood ? 'fill-ochre/55 stroke-ochre' : 'fill-lichen stroke-forest'}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
type SketchProps = { layout: Layout; options: LayoutOptions; aquarium: Aquarium };

function FamilySelect({
  label,
  families,
  value,
  onChange,
}: {
  label: string;
  families: { id: string; name: string }[];
  value: string | undefined;
  onChange: (id: string | undefined) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-xs text-lichen">
      {label}
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="h-9 w-full rounded-sm border border-line bg-peat px-2 text-sm text-bone"
      >
        <option value="">Suggested</option>
        {families.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function LayoutsPanel() {
  const aquarium = useEditorStore((s) => s.document?.aquarium);
  const count = useEditorStore((s) => s.document?.objects.length ?? 0);
  const addLayout = useEditorStore((s) => s.addLayout);
  const [options, setOptions] = useState<LayoutOptions>({});
  const [replace, setReplace] = useState(true);
  if (!aquarium) return null;
  const checkbox = 'flex items-center gap-2 text-sm';

  return (
    <section aria-label="Layouts" className="grid content-start gap-3 p-4">
      <h2 className="text-xl">Layouts</h2>
      <p className="text-xs text-lichen">
        Starting points built to fit your tank. Every stone can be moved afterwards.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <FamilySelect
          label="Stone"
          families={stoneFamilies}
          value={options.stone}
          onChange={(stone) => setOptions((o) => ({ ...o, stone }))}
        />
        <FamilySelect
          label="Wood"
          families={woodFamilies}
          value={options.wood}
          onChange={(wood) => setOptions((o) => ({ ...o, wood }))}
        />
      </div>
      <label className={checkbox}>
        <input
          type="checkbox"
          className="size-4 accent-moss"
          checked={options.mirror ?? false}
          onChange={(e) => setOptions((o) => ({ ...o, mirror: e.target.checked }))}
        />
        Swap left and right
      </label>
      {count > 0 && (
        <div className="grid gap-1">
          <label className={checkbox}>
            <input
              type="checkbox"
              className="size-4 accent-moss"
              checked={replace}
              onChange={(e) => setReplace(e.target.checked)}
            />
            Replace what’s in the tank
          </label>
          <p className="text-xs text-lichen">
            {replace
              ? 'Locked objects stay. Undo brings the rest back.'
              : 'Stones are fitted around what’s there. Any without room are left out.'}
          </p>
        </div>
      )}
      <ul className="-mx-1 grid gap-1 max-lg:sm:grid-cols-2">
        {layouts.map((layout) => (
          <li key={layout.id}>
            <button
              type="button"
              aria-label={`Use ${layout.name} layout`}
              onClick={() => addLayout(layout.id, { ...options, replace })}
              className="grid w-full gap-1 rounded-sm p-1 text-left hover:bg-fern"
            >
              <Sketch layout={layout} options={options} aquarium={aquarium} />
              <span className="text-sm font-semibold">{layout.name}</span>
              <span className="text-xs text-lichen">{layout.description}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
