import { backgrounds, backgroundStops, getBackground } from '@/assets/backgrounds';
import type { Aquarium } from '@/types/design';

type Props = { aquarium: Aquarium; onChange: (patch: Partial<Aquarium>) => void };

/** Colour of the film on the back glass. */
export function BackgroundForm({ aquarium, onChange }: Props) {
  const chosen = getBackground(aquarium.background);
  return (
    <section aria-labelledby="background-title" className="grid gap-3">
      <h2 id="background-title" className="flex items-baseline justify-between gap-2 text-xl">
        Background <span className="font-sans text-sm text-lichen">{chosen.name}</span>
      </h2>
      <div role="group" aria-labelledby="background-title" className="grid grid-cols-5 gap-2">
        {backgrounds.map(({ id, name, colours }) => (
          <button
            key={id}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={id === chosen.id}
            onClick={() => onChange({ background: id })}
            className="h-11 rounded-sm border border-line ring-ochre ring-offset-2 ring-offset-forest hover:border-bone aria-pressed:ring-2"
            style={{
              background: `linear-gradient(${colours.map((c, i) => `${c} ${backgroundStops[i] * 100}%`).join(', ')})`,
            }}
          />
        ))}
      </div>
    </section>
  );
}
