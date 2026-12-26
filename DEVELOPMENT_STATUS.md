# Development status

Last updated: 26 December 2026. Milestone 1 of 8 is complete.

## What works now

- **Tank:** length, width, height, glass and water level in centimetres, six presets, gross and water volume. The 3D tank follows every change, and impossible values are corrected.
- **Placing objects:** add from the library, move on three axes, turn, resize, rename, duplicate, delete, lock, hide, set on floor. Use the drag handles or type numbers.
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
2. **Assets (next):** GLB loader with per-asset attribution and licence, more stone and wood in several sizes, drag from the library into the tank.
3. **Composition:** Iwagumi, island, triangular and other presets; groups; multi-select.
4. **Planting and substrate:** clusters, carpets, attaching epiphytes, sloped soil, sand paths, quantities.
5. **2D editor:** Konva, on the same store.
6. **Rendering and export:** images, object list, blueprint.
7. **Supabase:** corrected schema, accounts, cloud saving, sharing, gallery.
8. **Pro:** entitlements, personal library, scan workflow.

## Known limits

- All assets are generated stand-ins, not photorealistic models.
- Objects can overlap each other. Only the glass and floor are enforced.
- An object too big for the tank is centred, flagged in the inspector, and may cross the glass.
- Shrinking a tank pushes objects inwards; enlarging it again does not spread them back. Undo does.
- Designs exist only in one browser. The same design open in two tabs: the last save wins.
- Rendering speed has not been measured on a real laptop graphics card.
- Browser tests were run by hand and are not in the repository yet.

## Missing 3D assets

No production GLB exists yet. Needed, ideally in 3 to 5 shapes each:

- **Stone:** Dragon/Ohko, Seiryu, Lava Rock, Black Lava, Elephant Skin
- **Wood:** Spider Wood, Malaysian, Branch Wood, Red Moor, Bonsai
- **Plants:** all 16 in the product brief
- **Substrate textures:** all 6 in the product brief

Open question: "Ohko" is the Japanese trade name for Dragon Stone. The brief lists both. They are separate entries for now, but one entry would be clearer to aquascapers.

## Technical decisions

- **The engine is separate from React.** `src/engine` holds all placement rules and is unit tested. The store and the viewport both go through `place()`.
- **Storage sits behind `ProjectRepository`.** Supabase can be added beside the browser version without changing the editor.
- **Stones resize evenly.** Real pieces do not stretch, so there is one size value, not three.
- **Document version stays at 1.** Old saves still open, and are validated with Zod.
- **The canvas draws only when something changes,** which saves battery on laptops.
- **No runtime downloads.** Fonts and lighting are bundled.
- **React stays on 19.2** until React Three Fiber is upgraded; version 9.5 does not accept 19.3.

## Checks

`npm run check` runs types, lint, unit tests and the production build.
