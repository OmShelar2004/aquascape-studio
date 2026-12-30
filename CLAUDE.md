# Aquascape Studio

3D aquascape planner at real centimetre scale. Next.js, React Three Fiber, Zustand and Zod. Designs are saved in the browser; there is no backend yet.

@AGENTS.md

<!-- Maintainers: Claude skips AGENTS.md when a CLAUDE.md exists, so the import above is needed.
Keep this file short: add a line when Claude repeats a mistake, delete lines it no longer needs. -->

## Commands

- `npm run check`: types, lint, unit tests and production build. Must pass before work is called done.
- `npx vitest run src/engine/stacking.test.ts`: one unit test file. Prefer this while iterating.
- `npm run test:browser`: Playwright, needs Google Chrome. It serves the last production build, so run `npm run build` first or it tests old code.
- `npx playwright test -g "part of a test name"`: one browser test.
- `npm run format`: Prettier. Run before committing.
- `npm run assets -- <id>`: rebuild one model. Without an id it rebuilds the whole library, about 4 minutes.

## Rules the code depends on

- **Units:** design documents, the store and the engine use centimetres and degrees. Three.js uses metres and radians. Convert only in the rendering layer, with `src/utils/units.ts`.
- **Origin:** the middle of the tank's inside floor. An object's `position` is its centre, not its base.
- **Layers:** `src/engine` is pure TypeScript: no React, Zustand or DOM. Placement rules belong there, not in components or the store.
- **Placement:** change position, rotation or scale through `place()` or the functions built on it, so pieces stay inside the glass.
- **Edits:** store actions change the document through `edit()` or its helpers in `editor-store.ts`. That is what settles pieces, records undo and marks the design unsaved.
- **No-op edits return the same object.** Identity (`===`) decides whether an undo step is recorded, so don't copy when nothing changed.
- **Drags:** wrap in `beginGesture()` and `endGesture()`, with `cancelGesture()` for Escape, so one drag is one undo step.
- **Order of `objects` is stacking order,** not just list order. Don't sort it.
- **Rendering is on demand** (`frameloop="demand"`). After changing Three.js objects outside React props, call `invalidate()`.
- **Storage:** the editor uses only the `ProjectRepository` interface, never `localStorage` directly.
- **`src/assets/catalogue.ts` is also run directly by Node** for `npm run assets`, where the `@/` alias doesn't resolve. Import only types there.

## Saved designs must keep opening

- New fields in `src/types/design.ts` are optional or have a default. The document version stays at 1.
- Never change or reuse an asset `id` in `src/assets/catalogue.ts`.

## Do not

- Edit `src/assets/models.json` or `src/assets/shapes.json` by hand; `npm run assets` writes them. Read `docs/ASSETS.md` before touching models.
- Apply `supabase/migrations/0001_initial_schema.sql`. It leaves tables without row level security.
- Upgrade React past 19.2 while React Three Fiber is on 9.5.
- Load fonts, models or lighting from other sites at runtime. Everything is bundled.
- Add buttons or pages for features that don't work yet, or describe generated models as scans.

## Working here

- Make the smallest change that solves the task. Mention unrelated problems instead of fixing them.
- If a request could mean two different things to the user of the app, ask first.
- For a bug, write a failing test first. Engine and store tests sit in `src/engine` and `src/store`; pointer, keyboard and 3D behaviour goes in `e2e/editor.spec.ts`.
- For visible changes, check the running app or a browser test, not only types.
- Use plain words and British spelling in interface text, comments and docs. Comments explain why.
- Read `DEVELOPMENT_STATUS.md` before starting a feature: it holds the milestone plan, known limits and past decisions. Update it when any of those change.
