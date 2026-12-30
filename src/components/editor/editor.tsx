'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { useEditorStore, type LoadState } from '@/store/editor-store';
import { BackgroundForm } from './background-form';
import { Inspector } from './inspector';
import { LayoutsPanel } from './layouts-panel';
import { LibraryPanel } from './library-panel';
import { SceneList } from './scene-list';
import { SelectionInspector } from './selection-inspector';
import { SubstrateForm } from './substrate-form';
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
  const selectedIds = useEditorStore((s) => s.selectedIds);
  const [mobilePanel, setMobilePanel] = useState<'library' | 'details'>('library');
  const [source, setSource] = useState<'pieces' | 'layouts'>('pieces');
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

  const selected = design.objects.filter((o) => selectedIds.includes(o.id));
  const panel = 'min-h-0 overflow-y-auto bg-forest max-lg:row-start-3';
  return (
    <main className="grid h-dvh grid-rows-[auto_1fr] overflow-hidden">
      <TopBar design={design} />
      <div className="grid min-h-0 grid-rows-[52%_auto_1fr] lg:grid-cols-[19rem_1fr_19rem] lg:grid-rows-1">
        <aside
          className={`${panel} border-line lg:border-r ${mobilePanel === 'library' ? '' : 'max-lg:hidden'}`}
        >
          <div
            role="group"
            aria-label="Add from"
            className="sticky top-0 z-10 grid grid-cols-2 border-b border-line bg-forest"
          >
            {(['pieces', 'layouts'] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={source === id}
                onClick={() => setSource(id)}
                className="h-10 border-b-2 border-transparent text-sm text-lichen hover:text-bone aria-pressed:border-ochre aria-pressed:text-bone"
              >
                {id === 'pieces' ? 'Pieces' : 'Layouts'}
              </button>
            ))}
          </div>
          {source === 'pieces' ? <LibraryPanel /> : <LayoutsPanel />}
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
            <SceneList design={design} />
          </section>
          <section className="p-4">
            {selected.length > 1 ? (
              <SelectionInspector key={selectedIds.join()} design={design} objects={selected} />
            ) : selected.length === 1 ? (
              <Inspector
                key={selected[0].id}
                object={selected[0]}
                objects={design.objects}
                aquarium={design.aquarium}
              />
            ) : (
              <>
                <h2 className="mb-3 text-xl">Tank</h2>
                <TankForm
                  aquarium={design.aquarium}
                  onChange={useEditorStore.getState().setAquarium}
                />
                <div className="mt-6">
                  <SubstrateForm
                    aquarium={design.aquarium}
                    onChange={useEditorStore.getState().setAquarium}
                  />{' '}
                </div>{' '}
                <div className="mt-6">
                  {' '}
                  <BackgroundForm
                    aquarium={design.aquarium}
                    onChange={useEditorStore.getState().setAquarium}
                  />{' '}
                </div>
              </>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
