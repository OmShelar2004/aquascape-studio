'use client';
import { useState } from 'react';
import { round } from '@/utils/units';

type Props = {
  label: string;
  value: number;
  onCommit: (value: number) => void;
  unit?: string;
  step?: number;
  disabled?: boolean;
};

/**
 * Commits on Enter, on leaving the field, or per arrow-key step, so a half-typed number never
 * reaches the design. Anything that isn't a number puts the current value back.
 */
export function NumberField({ label, value, onCommit, unit = 'cm', step = 1, disabled }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(round(value));

  const commit = () => {
    if (draft === null) return;
    const parsed = Number(draft.replace(',', '.'));
    setDraft(null);
    if (draft.trim() !== '' && Number.isFinite(parsed) && parsed !== round(value)) onCommit(parsed);
  };

  return (
    <label className="grid min-w-0 gap-1 text-xs text-lichen">
      {label}
      <span className="flex h-9 items-center rounded-sm border border-line bg-peat px-2 focus-within:border-ochre">
        <input
          className="w-full min-w-0 bg-transparent text-sm text-bone outline-none disabled:opacity-50"
          inputMode="decimal"
          aria-label={`${label} (${unit === '°' ? 'degrees' : unit === '%' ? 'percent' : unit})`}
          value={shown}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') setDraft(null);
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const from = Number(shown.replace(',', '.'));
              if (!Number.isFinite(from)) return;
              setDraft(null);
              onCommit(round(from + (e.key === 'ArrowUp' ? step : -step), 2));
            }
          }}
        />
        <span aria-hidden className="pl-1">
          {unit}
        </span>
      </span>
    </label>
  );
}
