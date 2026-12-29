'use client';
import { useState } from 'react';

type Props = {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  className?: string;
};

/** A name that can be edited in place. An empty name puts the old one back. */
export function TextField({ label, value, onCommit, className = '' }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      value={draft ?? value}
      maxLength={80}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null) onCommit(draft);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') setDraft(null);
      }}
      className={`min-w-0 rounded-sm border border-transparent bg-transparent px-2 py-1 hover:border-line focus:border-ochre focus:bg-peat focus:outline-none ${className}`}
    />
  );
}
