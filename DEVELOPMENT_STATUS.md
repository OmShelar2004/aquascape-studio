# Development status

Last updated: 30 December 2026. Milestones 1 to 3 of 8 are complete, and most of Milestone 4.

## What works now

- **Tank:** length, width, height, glass and water level in centimetres, six presets, gross and water volume. The 3D tank follows every change, and impossible values are corrected.
- **Substrate:** six materials, sloped from a front depth to a back depth, with an optional path of a second material. Pieces and layouts bed into it and follow the slope. Shows the litres to buy of each.
- **Background:** ten colours for the film on the back glass, kept with the design and used in the cinematic view.
- **Library:** 83 GLB models: 30 stones (6 types), 20 pieces of wood (5 types) and 33 plants (16 types). Search, filter, and a 3D preview showing size, source and licence.
- **Drag and drop:** drag from the library into any view. The real model follows the pointer and lands where it is let go, inside the glass. Escape cancels. Click, tap or Enter also adds.
- **Placing objects:** move on three axes, turn, resize, rename, duplicate, delete, lock, hide, set down. Drag it, use the handles, or type numbers.
- **Layouts:** Iwagumi, island, triangle, valley, driftwood and forest. Each is built to the proportions of the tank, in any of the 6 stones and 5 woods, and can be mirrored. It can replace what is in the tank (locked objects stay) or be fitted around it.
- **Several objects at once:** Shift-click, `Ctrl+A`, or "Select several" on touch screens. They move, turn, resize, duplicate and delete as one piece, by handles or by numbers.
- **Groups:** group, ungroup, rename, hide and lock. Clicking a member selects the group; double-click it, or use the list, to adjust it alone.
- **Direct handling:** take hold of any piece and drag it, with no need to select it first. It follows whatever surface is under the pointer, and scrolling turns it on the way. A quick bar under the tank turns, resizes, swaps shape, changes layer, copies and removes. Arrow keys nudge. Handles are still there for exact moves along one direction.
- **Plants on hardscape:** Anubias, Java Fern, Bucephalandra and Java Moss are fixed to the exact spot pointed at on stone or wood, and move, turn and resize with it. Pointed at open ground, they root there.
- **Rooted plants:** 12 of the 16 plant types grow only in the ground. They stand in the substrate in front of, behind or between stones, never on top of them. "Off floor" plants them deeper or shallower.
- **Cinematic view:** a button in the editor plays a film of the tank, about a minute long, with lens blur and plants moving in the current. The shots are planned from the design in `src/engine/film/shots.ts`. It can't be saved as a video yet.
- **Weaving wood:** wood added from the library stands in the substrate and passes between stones, instead of climbing on to them. "Off floor" pushes it into the sand or lifts it. The Weave button lays it on top of the stones instead.
- **Stacking:** stones, and wood that isn't weaving, are solid and never sink into each other. A piece moved on to another climbs on top of it and carries along whatever stands on it. The inspector chooses what each piece rests on and moves it a layer up or down. With "Stack" off, pieces are kept side by side instead.
- **Staying inside the glass:** checked against the real outline of the shape, after moving, turning, resizing or changing the tank.
- **Undo and redo:** 100 steps. A whole drag is one step.
- **Views:** 3D perspective, plus true orthographic front, side and top with centimetre rulers.
- **Real-tank measurements:** the gap from the selected object to each pane.
- **Designs:** any number, autosaved in the browser, with open, duplicate and delete. The single design saved by the first version is imported automatically.
- **Pages:** landing, new tank, my designs, library, editor. Accounts, gallery and pricing only say that they are not available yet.

## Audit of the first version

| Finding | Result |
| --- | --- |
| Locked objects could never be unlocked | Fixed |
| Every asset was drawn as Dragon Stone | Fixed: each has its own stand-in |
| Dragon Stone mesh was about 50% larger than its listed size | Fixed: every shape is tested against its listed size |
| Drag handles moved a wrapper, not the object | Fixed |
| One drag could erase the undo history | Fixed |
| All editor addresses opened the same single design | Fixed |
| Front and side views misplaced objects and ignored tank proportions | Replaced by orthographic cameras |
| Preview, Export and camera reset buttons did nothing | Preview and Export removed until they exist; reset works |
| Next.js 16.1.0 had published vulnerabilities | Upgraded to 16.5.2 |
| Tailwind imported but not connected | Connected |
| Database migration leaves `profiles` and `asset_categories` without row level security | **Open.** Do not apply `0001_initial_schema.sql` as it is. Milestone 7 |

## Plan

1. **Foundation: done.**
2. **Assets: done.**
3. **Composition: done.**
4. **Planting and substrate (in progress).** Done: sloped soil, sand paths, litres needed, attaching epiphytes, plant models. Next: planting clusters and carpets in one go, plant quantities, instancing.
5. **2D editor:** Konva, on the same store.
6. **Rendering and export:** images, object list, blueprint.
7. **Supabase:** corrected schema, accounts, cloud saving, sharing, gallery.
8. **Pro:** entitlements, personal library, scan workflow.

## Known limits

- All models are generated by our own scripts. They have detailed textures but are not scans, and are not photorealistic.
- Dragging from the library needs a mouse or pen. On touch screens, tap to add.
- In Front and Side views a dropped object lands midway along the direction that can't be seen.
- Repeated objects share geometry and textures but are drawn one by one. Instancing is still to come in Milestone 4.
- Pieces are compared in upright columns half a centimetre wide, using simplified shapes, so contact is right to within a few millimetres. A piece can go under an arch but not into a hollow in a stone's side.
- Stacked pieces don't tip or slide: one can balance on a point that would not hold in real life.
- Designs saved before stacking have any merged pieces separated when opened.
- An object too big for the tank is centred, flagged in the inspector, and may cross the glass.
- Substrate slopes only from front to back: no side slopes, mounds or terraces. There is one path at most, always 1 cm lower than the ground beside it.
- On a slope a piece sits at the average height of the ground under its foot, so it is pressed in on the high side.
- Woven wood can pass straight through a stone, not only beside it: nothing stops the overlap. Stones can't rest on it.
- Wood in ready-made layouts, and in older designs, lies on top of stones until Weave is turned on.
- Leaves can pass through stone and wood, and a fixed plant does not tilt to match the surface. Nudged with the arrow keys, it can leave the surface.
- Clicking an epiphyte in the library, instead of dragging it, still stands it on the floor.
- Turning or resizing a fixed plant by numbers works from its middle, so its base can leave the surface.
- A dense planting is heavy to draw: stem and carpet plants have 12,000 to 26,000 triangles each.
- The outlines and solid shapes of all models load with the editor, about 700 KB, or 340 KB compressed. They should load on demand before the library grows much more.
- Locked pieces stay where they are when the substrate changes, so they can end up buried or held up.
- Litres needed do not allow for soil settling, or for stones buried in it.
- Layouts hold stone and wood only, until plants arrive in Milestone 4. They leave the substrate as it is. They do not rebuild themselves when the tank changes size; use the layout again.
- In a very small or crowded tank, a layout leaves out pieces that have no room.
- An arrangement turns only about the vertical, and a turn that can't fit in the tank is refused.
- Groups do not nest, and there is no drag-a-box selection.
- Shrinking a tank pushes objects inwards, keeping groups arranged if they still fit; enlarging it again does not spread them back. Undo does.
- Designs exist only in one browser. The same design open in two tabs: the last save wins.
- Rendering speed has not been measured on a real laptop graphics card.

## Missing 3D assets

- **Stone and wood:** all 11 types in the brief have generated models. Scans or artist-made models are still wanted for all of them; `docs/ASSETS.md` explains how to swap one in.
- **Plants:** 16 types have generated models. The brief's own list of 16 is not in this repository, so 15 were chosen from common aquascaping plants and should be checked against it.
- **Substrate textures:** the 6 materials are drawn by the app (`src/assets/substrates.ts`), not photographed. The choice of six should be checked against the brief.

Open question: "Ohko" is the Japanese trade name for Dragon Stone. The brief lists both. They are separate entries for now, but one entry would be clearer to aquascapers.

## Technical decisions

- **The engine is separate from React.** `src/engine` holds all placement rules and is unit tested. The store and the viewport both go through `place()`.
- **Storage sits behind `ProjectRepository`.** Supabase can be added beside the browser version without changing the editor.
- **Stones resize evenly.** Real pieces do not stretch, so there is one size value, not three.
- **Document version stays at 1.** Old saves still open, and are validated with Zod.
- **The canvas draws only when something changes,** which saves battery on laptops.
- **No runtime downloads.** Fonts and lighting are bundled.
- **React stays on 19.2** until React Three Fiber is upgraded; version 9.5 does not accept 19.3.

- **Substrate belongs to the tank.** It is an optional part of `aquarium`, so older designs still open. `groundAt()` gives its height for placing, drawing and measuring alike.
- **The camera is only reframed for a new view, a new tank size or Fit.** Resizing the window keeps a view that was set by hand.
- **Stacking order is the order of objects in the design.** `settle()` runs after every edit and rests each object on those before it, so merged pieces can't be saved. `src/assets/shapes.json` holds the solid shapes, made from the GLB files by `scripts/assets/shapes.ts`.
- **Several objects move as one solid piece.** `transformTogether()` checks their shared outline against the glass, so an arrangement is never squashed. During a drag it works from where the drag began, so errors can't build up.
- **Groups are optional in saved designs,** so designs from before Milestone 3 still open.
- **Layouts are rules, not saved positions.** `src/engine/layouts` describes each piece as a share of the tank.
- **Models are measured from the GLB files,** not from what the catalogue claims. The outline ships with the app, so placement works before a model has downloaded.
- **Two levels of detail** per model where useful. The lighter one is drawn from 3 m away.
- **The film has its own canvas** in a dialog, so the editor's camera, selection and shortcuts are left alone. Its resolution is capped at 1.25 because the lens blur is paid for per pixel; that keeps 60 frames a second on an Apple laptop.
- **Each shape is its own asset.** The first shape of a type keeps the original id, so old designs still open.

## Checks

`npm run check` runs types, lint, unit tests and the production build. After a build, `npm run test:browser` runs the browser tests; it needs Google Chrome.
