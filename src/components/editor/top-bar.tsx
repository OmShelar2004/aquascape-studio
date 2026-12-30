'use client';
import { Clapperboard, Redo2, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { projects } from '@/storage/browser-projects';
import { useEditorStore, type SaveState } from '@/store/editor-store';
import type { DesignDocument } from '@/types/design';
import { FilmPlayer } from './film-player';

const saveMessages: Record<SaveState, string> = {
  saved: `Saved in ${projects.location}`,
  unsaved: 'Saving…',
  full: 'Not saved: browser storage is full',
  unavailable: 'Not saved: this browser is blocking storage',
};

export function TopBar({ design }: { design: DesignDocument }) {
  const [filming, setFilming] = useState(false);
  const isEmpty = !design.objects.some((o) => o.visible);
  const saveState = useEditorStore((s) => s.saveState);
  const canUndo = useEditorStore((s) => s.history.past.length > 0);
  const canRedo = useEditorStore((s) => s.history.future.length > 0);
  const { undo, redo, save, renameDesign } = useEditorStore.getState();
  const failed = saveState === 'full' || saveState === 'unavailable';
  return (
    <header className="flex h-14 items-center gap-2 border-b border-line bg-forest px-3 sm:px-4">
      <Link href="/dashboard" className="rounded-sm px-2 py-1 text-sm text-lichen hover:text-bone">
        My designs
      </Link>
      <span aria-hidden className="text-line">
        /
      </span>
      <h1 className="min-w-0 flex-1">
        <TextField
          label="Design name"
          value={design.name}
          onCommit={renameDesign}
          className="w-full max-w-80 truncate font-display text-lg"
        />
      </h1>
      <p
        role="status"
        className={`text-sm max-sm:sr-only ${failed ? 'not-sr-only! text-rust' : 'text-lichen'}`}
      >
        {saveMessages[saveState]}
      </p>
      {failed && <Button onClick={() => void save()}>Try again</Button>}
      <IconButton label="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}>
        <Undo2 size={18} />
      </IconButton>
      <IconButton label="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={redo}>
        <Redo2 size={18} />
      </IconButton>
      <Button
        disabled={isEmpty}
        title={isEmpty ? 'Add something to the tank first' : 'Play slow, close shots of your tank'}
        onClick={() => setFilming(true)}
      >
        <Clapperboard size={17} aria-hidden />
        <span className="max-sm:sr-only">Cinematic</span>
      </Button>
      {filming && <FilmPlayer design={design} onClose={() => setFilming(false)} />}
    </header>
  );
}
