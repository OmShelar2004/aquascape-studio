'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { useEditorStore, type LoadState } from '@/store/editor-store';
import { Inspector } from './inspector';
import { LibraryPanel } from './library-panel';
import { SceneList } from './scene-list';
import { TankForm } from './tank-form';
import { TopBar } from './top-bar';
import { useAutosave } from './use-autosave';
import { useShortcuts } from './use-shortcuts';
import { Viewport } from './viewport';

const problems: Record<Exclude<LoadState, 'loading' | 'ready'>, { title: string; help: string }> = {
  missing: {
    title: 'This design isn’t in this browser',
    help: 'Designs are kept in the browser they were made in. It may have been deleted, or made on another device.',
  },
  damaged: {
    title: 'This design can’t be read',
    help: 'The saved data is incomplete. It has been left as it is, and your other designs are not affected.',
  },
  unavailable: {
    title: 'This browser is blocking storage',
    help: 'Allow site data for this page, or leave private browsing, then reload.',
  },
};

export function Editor({ projectId }: { projectId: string }) {
  const loadState = useEditorStore((s) => s.loadState);
  const design = useEditorStore((s) => s.document);
  const selectedId = useEditorStore((s) => s.selectedId);
  const [mobilePanel, setMobilePanel] = useState<'library' | 'details'>('library');
  useAutosave();
  useShortcuts();
  useEffect(() => {
    void useEditorStore.getState().open(projectId);
  }, [projectId]);

  if (loadState !== 'loading' && loadState !== 'ready') {
    const { title, help } = problems[loadState];
    return (
      <main className="grid min-h-dvh place-content-center gap-4 p-8">
        <h1 className="text-3xl">{title}</h1>
        <p className="max-w-md text-lichen">{help}</p>
        <Link href="/dashboard" className={buttonClass('primary', 'justify-self-start')}>
          Go to my designs
        </Link>
      </main>
    );
  }
  if (!design)
    return (
      <p role="status" className="grid min-h-dvh place-items-center text-lichen">
        Opening your design…
      </p>
    );

  const selected = design.objects.find((o) => o.id === selectedId);
  const panel = 'min-h-0 overflow-y-auto bg-forest max-lg:row-start-3';
  return (
    <main className="grid h-dvh grid-rows-[auto_1fr] overflow-hidden">
      <TopBar name={design.name} />
      <div className="grid min-h-0 grid-rows-[52%_auto_1fr] lg:grid-cols-[17rem_1fr_19rem] lg:grid-rows-1">
        <aside
          className={`${panel} border-line lg:border-r ${mobilePanel === 'library' ? '' : 'max-lg:hidden'}`}
        >
          <LibraryPanel />
        </aside>
        <Viewport design={design} />
        <div
          role="group"
          aria-label="Panel"
          className="grid grid-cols-2 border-y border-line bg-peat lg:hidden"
        >
          {(['library', 'details'] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={mobilePanel === id}
              onClick={() => setMobilePanel(id)}
              className="h-11 text-sm text-lichen aria-pressed:bg-forest aria-pressed:text-bone"
            >
              {id === 'library' ? 'Library' : 'Tank and objects'}
            </button>
          ))}
        </div>
        <aside
          aria-label="Tank and objects"
          className={`${panel} border-line lg:border-l ${mobilePanel === 'details' ? '' : 'max-lg:hidden'}`}
        >
          <section className="border-b border-line p-4">
            <h2 className="mb-2 text-xl">In the tank</h2>
            <SceneList objects={design.objects} />
          </section>
          <section className="p-4">
            {selected ? (
              <Inspector key={selected.id} object={selected} aquarium={design.aquarium} />
            ) : (
              <>
                <h2 className="mb-3 text-xl">Tank</h2>
                <TankForm
                  aquarium={design.aquarium}
                  onChange={useEditorStore.getState().setAquarium}
                />
              </>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
