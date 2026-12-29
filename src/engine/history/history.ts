/** Undo history. `present` lives with the owner; this only holds what is on either side of it. */
export type History<T> = { past: T[]; future: T[] };

export const HISTORY_LIMIT = 100;
export const emptyHistory = <T>(): History<T> => ({ past: [], future: [] });

export const record = <T>(history: History<T>, previous: T): History<T> => ({
  past: [...history.past.slice(-(HISTORY_LIMIT - 1)), previous],
  future: [],
});

export function stepBack<T>(history: History<T>, present: T) {
  const previous = history.past.at(-1);
  if (previous === undefined) return null;
  return {
    present: previous,
    history: { past: history.past.slice(0, -1), future: [present, ...history.future] },
  };
}

export function stepForward<T>(history: History<T>, present: T) {
  if (history.future.length === 0) return null;
  const [next, ...future] = history.future;
  return { present: next, history: { past: [...history.past, present], future } };
}
