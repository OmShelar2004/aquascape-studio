# 3D assets

Every object in the library is a GLB file in `public/assets`, described in `src/assets/catalogue.ts`.

| File | Made by |
| --- | --- |
| `src/assets/catalogue.ts` | You: name, size, material, source and licence |
| `public/assets/<type>/<id>.glb` | `npm run assets`, or supplied by you |
| `public/assets/thumbnails/<id>.webp` | `npm run assets` |
| `src/assets/models.json` | `npm run assets`. Do not edit |
| `src/assets/shapes.json` | `npm run assets`. Solid shapes for stacking. Do not edit |

`npm run assets` needs Google Chrome for the thumbnails and takes about four minutes for the whole library. Add ids to do only some: `npm run assets -- lava-rock`.

## Replace a generated model with a scan or a licensed model

1. **Check the licence** allows use in a commercial web app. Do not use models found on the internet without one.
2. **Prepare the GLB** in Blender:
   - Real size in metres: a 16 cm stone is 0.16 long
   - Y up, origin at the middle of its bounding box, transforms applied
   - Textures of 1024 px or less, about 6,000 triangles and 500 KB
   - Optional: a second mesh of about 1,000 triangles. Name the two `LOD0` and `LOD1`
   - Compression: Meshopt or none. Draco is not supported
3. **Save it** over `public/assets/hardscape/<id>.glb`.
4. **Update its entry** in the catalogue: set `dimensions`, and give it its own `source` with `method: 'scan'` or `'modelled'`, the author, the licence and a `url`.
5. **Run** `npm run assets -- <id>`. It stops with an explanation if the file and the listed size disagree by more than 1 mm.

To add a new shape instead, add a `shape(...)` line to the catalogue first. Never change an existing `id`: saved designs refer to it.

## Generated models

Recipes are in `scripts/assets/recipes.ts`. Rocks come from one surface function, sampled coarsely for the mesh and at every pixel for the colour and normal maps. Wood is grown branch by branch. The same recipe always makes the same shape.
