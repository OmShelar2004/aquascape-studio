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
| `src/engine` | Tank maths, placement rules, groups, layouts, undo history. No React. |
| `src/store` | Editor state (Zustand) |
| `src/storage` | Saving designs |
| `src/assets` | Catalogue of stone, wood and plants |
| `public/assets` | GLB models and thumbnails |
| `scripts/assets` | Makes and measures the models |
| `e2e` | Browser tests |
| `src/editor/3d` | The 3D viewport |
| `src/components` | Interface |

To add or replace a model, see [docs/ASSETS.md](docs/ASSETS.md).

## Editor shortcuts

Drag a piece to move it, and scroll while dragging to turn it (or press `,` and `.`). `Esc` cancels the drag.

With a piece selected: arrow keys nudge it 1 cm (5 cm with `Shift`), `,` and `.` turn it, `-` and `+` resize it, `X` tries another shape.

`V` drag pieces, `W` move with handles, `E` turn with handles, `R` resize with handles, `F` fit view, `Esc` deselect, `Delete` delete, `Ctrl+D` duplicate, `Ctrl+Z` undo, `Ctrl+Shift+Z` redo.

`Shift`+click adds to the selection, `Ctrl+A` selects all, `Ctrl+G` groups, `Ctrl+Shift+G` ungroups. Double-click picks one object out of a group. On a Mac, `Cmd` works in place of `Ctrl`.

## Status

See [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for what works, what is missing and what comes next. Supabase is not connected yet; do not apply the migration in `supabase/` until it is corrected in Milestone 7.
