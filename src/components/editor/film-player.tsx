'use client';
import { Pause, Play, SkipForward, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { IconButton } from '@/components/ui/button';
import { momentAt, planShots, startOf } from '@/engine/film/shots';
import type { DesignDocument } from '@/types/design';

const FilmCanvas = dynamic(() => import('@/editor/3d/film-canvas').then((m) => m.FilmCanvas), {
  ssr: false,
});

/** Milliseconds without a movement before the controls fade away. */
const IDLE = 2500;

/** Slow, close camera moves around the finished tank, filling the window. */
export function FilmPlayer({ design, onClose }: { design: DesignDocument; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const clock = useRef(0);
  const shots = useMemo(() => planShots(design), [design]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [idle, setIdle] = useState(false);
  const [stirs, setStirs] = useState(0);
  useEffect(() => {
    dialog.current?.showModal();
    // Not the first button, which would keep the controls on screen.
    dialog.current?.focus();
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setIdle(true), IDLE);
    return () => clearTimeout(timer);
  }, [stirs]);

  const wake = () => {
    setIdle(false);
    setStirs((n) => n + 1);
  };
  const next = () => {
    clock.current = startOf(shots, momentAt(shots, clock.current).index + 1);
    setPlaying(true);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    // Keep the editor's shortcuts from acting on the tank behind.
    e.stopPropagation();
    wake();
    if (e.key === 'ArrowRight') next();
    // On a button, Space already presses it.
    if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      setPlaying((on) => !on);
    }
  };
  const hidden = idle && playing;
  return (
    <dialog
      ref={dialog}
      // Focusable, so that a click on the picture doesn't hand the keyboard back to the editor.
      tabIndex={-1}
      onClose={onClose}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerDown={wake}
      aria-label="Cinematic view"
      className={`m-0 h-dvh max-h-none w-screen max-w-none bg-black text-bone outline-none ${hidden ? 'cursor-none' : ''}`}
    >
      <div className="grid h-full place-items-center">
        <div className="aspect-[4/5] max-h-full w-full sm:aspect-[21/9]">
          <FilmCanvas
            design={design}
            shots={shots}
            playing={playing}
            clockRef={clock}
            onShot={setIndex}
          />
        </div>
      </div>
      <div
        className={`absolute inset-x-4 bottom-4 flex items-center gap-1 transition-opacity duration-500 has-focus-visible:opacity-100 ${hidden ? 'opacity-0' : ''}`}
      >
        <IconButton
          label={playing ? 'Pause (Space)' : 'Play (Space)'}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </IconButton>
        <IconButton label="Next shot (Right arrow)" onClick={next}>
          <SkipForward size={18} />
        </IconButton>
        <p className="ml-2 min-w-0 flex-1 truncate text-sm text-lichen">
          {index + 1} of {shots.length}: {shots[index]?.name}
        </p>
        <IconButton label="Close (Esc)" onClick={() => dialog.current?.close()}>
          <X size={18} />
        </IconButton>
      </div>
    </dialog>
  );
}
