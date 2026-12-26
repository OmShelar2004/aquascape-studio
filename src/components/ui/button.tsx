import type { ComponentProps } from 'react';

const looks = {
  primary: 'bg-ochre text-peat font-semibold hover:bg-[#e3b76d]',
  quiet: 'border border-line text-bone hover:bg-fern',
  danger: 'border border-line text-rust hover:bg-fern',
} as const;

export const buttonClass = (look: keyof typeof looks = 'quiet', extra = '') =>
  `inline-flex min-h-9 items-center justify-center gap-2 rounded-sm px-3.5 text-sm transition-colors disabled:opacity-40 disabled:pointer-events-none ${looks[look]} ${extra}`;

export function Button({
  look,
  className,
  ...props
}: ComponentProps<'button'> & { look?: keyof typeof looks }) {
  return <button type="button" {...props} className={buttonClass(look, className)} />;
}

/** Square icon button. The label is both the tooltip and the accessible name. */
export function IconButton({
  label,
  pressed,
  className = '',
  ...props
}: ComponentProps<'button'> & { label: string; pressed?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      {...props}
      className={`grid size-9 shrink-0 place-items-center rounded-sm transition-colors hover:bg-fern disabled:pointer-events-none disabled:opacity-35 aria-pressed:bg-moss aria-pressed:text-peat ${className}`}
    />
  );
}
