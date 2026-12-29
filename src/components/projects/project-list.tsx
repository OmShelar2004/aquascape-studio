'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonClass } from '@/components/ui/button';
import { projects } from '@/storage/browser-projects';
import type { ProjectSummary } from '@/storage/projects';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** The tank's front, drawn to the same scale for every design so sizes can be compared. */
function TankOutline({ length, height }: { length: number; height: number }) {
  return (
    <svg viewBox="0 0 124 56" className="h-14 w-31 shrink-0" aria-hidden>
      <rect
        x={2}
        y={54 - height}
        width={Math.min(120, length)}
        height={height}
        className="fill-fern stroke-lichen"
        strokeWidth={1}
      />
    </svg>
  );
}

export function ProjectList() {
  const [items, setItems] = useState<ProjectSummary[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const refresh = useCallback(
    () =>
      projects.list().then(setItems, () => {
        setItems([]);
        setMessage('This browser is blocking storage. Allow site data for this page, then reload.');
      }),
    [],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const duplicate = async (id: string) => {
    const found = await projects.load(id);
    const saved =
      found.ok &&
      (await projects.save(crypto.randomUUID(), {
        ...found.document,
        name: `${found.document.name} copy`,
      }));
    setMessage(saved && saved.ok ? null : 'The copy couldn’t be saved in this browser.');
    await refresh();
  };
  const remove = async (id: string) => {
    await projects.remove(id);
    setConfirming(null);
    await refresh();
  };

  if (!items)
    return (
      <p role="status" className="text-lichen">
        Looking for your designs…
      </p>
    );
  return (
    <>
      {message && (
        <p role="alert" className="mb-4 text-rust">
          {message}
        </p>
      )}
      {items.length === 0 ? (
        <div className="grid justify-items-start gap-4 border-t border-line pt-6">
          <p className="max-w-md text-lichen">
            Nothing here yet. Enter your tank’s measurements and start placing stone.
          </p>
          <Link href="/create" className={buttonClass('primary')}>
            New design
          </Link>
        </div>
      ) : (
        <ul className="border-t border-line">
          {items.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-4"
            >
              <TankOutline {...p.aquarium} />
              <div className="min-w-48 flex-1">
                <Link href={`/editor/${p.id}`} className="font-display text-xl hover:text-ochre">
                  {p.name}
                </Link>
                <p className="text-sm text-lichen">
                  {p.aquarium.length} × {p.aquarium.width} × {p.aquarium.height} cm,{' '}
                  {p.objectCount === 1 ? '1 object' : `${p.objectCount} objects`}, changed{' '}
                  {dateFormat.format(new Date(p.updatedAt))}
                </p>
              </div>
              {confirming === p.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm">Delete for good?</span>
                  <Button look="danger" onClick={() => void remove(p.id)}>
                    Delete
                  </Button>
                  <Button onClick={() => setConfirming(null)}>Keep</Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button aria-label={`Duplicate ${p.name}`} onClick={() => void duplicate(p.id)}>
                    Duplicate
                  </Button>
                  <Button
                    look="danger"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => setConfirming(p.id)}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
