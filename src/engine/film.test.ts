import { describe, expect, it } from 'vitest';
import { aquariumPresets } from '@/engine/aquarium/aquarium';
import { defaultSubstrate } from '@/engine/aquarium/substrate';
import { createObject } from '@/engine/objects/objects';
import type { Aquarium, DesignDocument, SceneObject } from '@/types/design';
import { cameraAt, momentAt, planShots, startOf } from './film/shots';

const tank = aquariumPresets[3].aquarium;
const design = (objects: SceneObject[], aquarium = tank): DesignDocument => ({
  version: 1,
  name: 'Test',
  aquarium: { ...aquarium, substrate: defaultSubstrate(aquarium) },
  objects,
  groups: [],
});
const make = (assetId: string, aquarium: Aquarium) => createObject(assetId, [], aquarium)!;
const stone = make('dragon-stone', tank);
const fern = make('java-fern', tank);

describe('film', () => {
  it('has nothing to show when no piece can be seen', () => {
    expect(planShots(design([]))).toEqual([]);
    expect(planShots(design([{ ...stone, visible: false }]))).toEqual([]);
  });

  it('films the biggest stone and the plants, and leaves out what is hidden', () => {
    const names = planShots(
      design([
        { ...stone, name: 'Big stone' },
        { ...fern, name: 'Fern' },
        { ...make('anubias', tank), name: 'Hidden', visible: false },
      ]),
    ).map((s) => s.name);
    expect(names).toContain('Big stone');
    expect(names).toContain('Fern');
    expect(names.join()).not.toContain('Hidden');
  });

  it('keeps the camera in front of the glass, above the floor and in focus, in every tank', () => {
    for (const { aquarium } of aquariumPresets)
      for (const objects of [
        [make('dragon-stone-small', aquarium)],
        [make('dragon-stone-small', aquarium), make('anubias-nana', aquarium)],
      ]) {
        const { aquarium: filled, objects: all } = design(objects, aquarium);
        for (const shot of planShots(design(all, aquarium)))
          for (let share = 0; share <= 1; share += 0.1) {
            const { eye, frame, focus } = cameraAt(shot, share, filled);
            expect(eye[2], shot.name).toBeGreaterThan(aquarium.width / 2 + 5);
            expect(eye[1], shot.name).toBeGreaterThan(0);
            expect(focus, shot.name).toBeGreaterThan(5);
            expect(Math.min(...frame), shot.name).toBeGreaterThan(0);
          }
      }
  });

  it('runs through every shot, dark at each cut, and then starts again', () => {
    const shots = planShots(design([stone, fern]));
    shots.forEach((shot, i) => {
      const start = startOf(shots, i);
      expect(momentAt(shots, start)).toMatchObject({ index: i, share: 0, light: 0 });
      expect(momentAt(shots, start + shot.seconds / 2)).toMatchObject({ index: i, light: 1 });
    });
    expect(momentAt(shots, startOf(shots, shots.length) + 1).index).toBe(0);
  });
});
