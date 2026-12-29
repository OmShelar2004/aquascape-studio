import { substrateMaterials } from '@/assets/substrates';
import { NumberField } from '@/components/ui/number-field';
import { defaultPath, defaultSubstrate, substrateLitres } from '@/engine/aquarium/substrate';
import type { Aquarium, Substrate } from '@/types/design';
import { round } from '@/utils/units';

type Props = { aquarium: Aquarium; onChange: (patch: Partial<Aquarium>) => void };

function MaterialSelect({
  label,
  value,
  none,
  onChange,
}: {
  label: string;
  value: string;
  /** Name of the empty choice, if there is one. */
  none?: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-xs text-lichen">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-sm border border-line bg-peat px-2 text-sm text-bone"
      >
        {none && <option value="">{none}</option>}
        {substrateMaterials.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SubstrateForm({ aquarium, onChange }: Props) {
  const { substrate } = aquarium;
  const path = substrate?.path;
  const litres = substrateLitres(aquarium);
  const change = (patch: Partial<Substrate>) =>
    onChange({ substrate: { ...(substrate ?? defaultSubstrate(aquarium)), ...patch } });
  const changePath = (patch: Partial<NonNullable<Substrate['path']>>) =>
    change({ path: { ...(path ?? defaultPath(aquarium)), ...patch } });

  return (
    <section aria-label="Substrate" className="grid gap-3">
      <h2 className="text-xl">Substrate</h2>
      <MaterialSelect
        label="Material"
        none="None (bare glass)"
        value={substrate?.material ?? ''}
        onChange={(material) =>
          material ? change({ material }) : onChange({ substrate: undefined })
        }
      />
      {substrate && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              label="Front depth"
              step={0.5}
              value={substrate.front}
              onCommit={(front) => change({ front })}
            />
            <NumberField
              label="Back depth"
              step={0.5}
              value={substrate.back}
              onCommit={(back) => change({ back })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-moss"
              checked={path !== undefined}
              onChange={(e) => (e.target.checked ? changePath({}) : change({ path: undefined }))}
            />
            Path from front to back
          </label>
          {path && (
            <>
              <MaterialSelect
                label="Path material"
                value={path.material}
                onChange={(material) => changePath({ material })}
              />
              <div className="grid grid-cols-3 gap-2">
                <NumberField
                  label="Path width"
                  value={path.width}
                  onCommit={(width) => changePath({ width })}
                />
                <NumberField
                  label="Path at front"
                  value={path.front}
                  onCommit={(front) => changePath({ front })}
                />
                <NumberField
                  label="Path at back"
                  value={path.back}
                  onCommit={(back) => changePath({ back })}
                />
              </div>
              <p className="text-xs text-lichen">
                Positions are measured from the tank centre. The path narrows to half its width at
                the back.
              </p>
            </>
          )}
          <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
            <dt className="text-lichen">Substrate needed</dt>
            <dd className="text-right">{round(litres.main)} L</dd>
            {path && (
              <>
                <dt className="text-lichen">Path material needed</dt>
                <dd className="text-right">{round(litres.path)} L</dd>
              </>
            )}
          </dl>
        </>
      )}
    </section>
  );
}
