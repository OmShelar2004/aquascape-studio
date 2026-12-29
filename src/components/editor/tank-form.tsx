import { NumberField } from '@/components/ui/number-field';
import { aquariumPresets, grossLitres, waterLitres } from '@/engine/aquarium/aquarium';
import { substrateLitres } from '@/engine/aquarium/substrate';
import type { Aquarium } from '@/types/design';
import { round } from '@/utils/units';

type Props = { aquarium: Aquarium; onChange: (patch: Partial<Aquarium>) => void };

export function TankForm({ aquarium: a, onChange }: Props) {
  return (
    <div className="grid gap-4">
      <div role="group" aria-label="Common tank sizes" className="flex flex-wrap gap-1.5">
        {aquariumPresets.map(({ id, name, aquarium }) => {
          const active =
            aquarium.length === a.length &&
            aquarium.width === a.width &&
            aquarium.height === a.height;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              title={`${aquarium.length} × ${aquarium.width} × ${aquarium.height} cm`}
              onClick={() => onChange(aquarium)}
              className="min-h-8 rounded-sm border border-line px-2.5 text-sm hover:bg-fern aria-pressed:border-moss aria-pressed:bg-moss aria-pressed:text-peat"
            >
              {name}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <NumberField label="Length" value={a.length} onCommit={(length) => onChange({ length })} />
        <NumberField label="Width" value={a.width} onCommit={(width) => onChange({ width })} />
        <NumberField label="Height" value={a.height} onCommit={(height) => onChange({ height })} />
        <NumberField
          label="Glass"
          step={0.1}
          value={a.glass}
          onCommit={(glass) => onChange({ glass })}
        />
        <NumberField
          label="Water depth"
          value={a.water}
          onCommit={(water) => onChange({ water })}
        />
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
        <dt className="text-lichen">Tank volume</dt>
        <dd className="text-right">{round(grossLitres(a))} L</dd>
        <dt className="text-lichen">Water, before hardscape</dt>
        <dd className="text-right">{round(waterLitres(a) - substrateLitres(a).underwater)} L</dd>
      </dl>
    </div>
  );
}
