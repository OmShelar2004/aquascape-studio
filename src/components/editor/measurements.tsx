import { interior, type Box } from '@/engine/aquarium/aquarium';
import type { Aquarium } from '@/types/design';
import { round } from '@/utils/units';

/** What to measure with a ruler when building the real tank. `box` is in tank coordinates. */
export function Measurements({ box, aquarium }: { box: Box; aquarium: Aquarium }) {
  const space = interior(aquarium);
  const size = box.max.map((v, i) => round(v - box.min[i]));
  const gaps: [string, number][] = [
    ['Left glass', box.min[0] - space.min[0]],
    ['Right glass', space.max[0] - box.max[0]],
    ['Front glass', space.max[2] - box.max[2]],
    ['Back glass', box.min[2] - space.min[2]],
  ];
  return (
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
  );
}
