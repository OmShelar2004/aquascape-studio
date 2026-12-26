# Aquascape Studio

Plan an aquascape in 3D at real centimetre scale, then recreate it in the glass.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No account or environment variables are needed; designs are saved in your browser.

Before committing, run `npm run check` (types, lint, tests, build) and `npm run format`.

## Where things are

| Folder | Holds |
| --- | --- |
| `src/engine` | Tank maths, placement rules, undo history. No React. |
| `src/store` | Editor state (Zustand) |
| `src/storage` | Saving designs |
| `src/assets` | Catalogue and generated stand-in shapes |
| `src/editor/3d` | The 3D viewport |
| `src/components` | Interface |

## Editor shortcuts

`W` move, `E` turn, `R` resize, `F` fit view, `Esc` deselect, `Delete` delete, `Ctrl+D` duplicate, `Ctrl+Z` undo, `Ctrl+Shift+Z` redo.

## Status

See [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for what works, what is missing and what comes next. Supabase is not connected yet; do not apply the migration in `supabase/` until it is corrected in Milestone 7.
