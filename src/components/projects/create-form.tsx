'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TankForm } from '@/components/editor/tank-form';
import { Button } from '@/components/ui/button';
import { LazyTankCanvas } from '@/editor/3d/lazy-tank-canvas';
import { defaultAquarium, resizeAquarium } from '@/engine/aquarium/aquarium';
import { projects } from '@/storage/browser-projects';
import type { DesignDocument } from '@/types/design';

export function CreateForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [aquarium, setAquarium] = useState(defaultAquarium);
  const [error, setError] = useState<string | null>(null);
  const design: DesignDocument = {
    version: 1,
    name: name.trim() || 'Untitled scape',
    aquarium,
    objects: [],
    groups: [],
  };

  const create = async () => {
    const id = crypto.randomUUID();
    const result = await projects.save(id, design);
    if (result.ok) return router.push(`/editor/${id}`);
    setError(
      result.reason === 'full'
        ? 'Browser storage is full. Delete a design you no longer need, then try again.'
        : 'This browser is blocking storage. Allow site data for this page, then try again.',
    );
  };

  return (
    <div className="grid lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[24rem_1fr]">
      <form
        className="grid content-start gap-6 px-5 py-8 sm:px-8"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <h1 className="text-4xl">Set up your tank</h1>
        <label className="grid gap-1 text-xs text-lichen">
          Design name
          <input
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            placeholder="Untitled scape"
            className="h-10 rounded-sm border border-line bg-forest px-2.5 text-base text-bone placeholder:text-lichen"
          />
        </label>
        <TankForm
          aquarium={aquarium}
          onChange={(patch) => setAquarium((a) => resizeAquarium(a, patch))}
        />
        {error && (
          <p role="alert" className="text-sm text-rust">
            {error}
          </p>
        )}
        <Button type="submit" look="primary" className="h-11">
          Create tank
        </Button>
      </form>
      <div className="room h-[50vh] lg:h-auto">
        <LazyTankCanvas document={design} />
      </div>
    </div>
  );
}
