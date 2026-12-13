# Aquascape Studio

A dimensional, browser-first aquascaping workspace. The MVP has a polished landing/dashboard, a React Three Fiber aquarium whose geometry follows centimetre-based dimensions, a procedural Dragon Stone, 2D top-view foundation, transform controls, undo/redo, and local demo persistence.

## Run locally

`npm install` then `npm run dev`. Use `npm run typecheck`, `npm run lint`, and `npm run build` before release.

## Environment and Supabase

Copy `.env.example` to `.env.local` and provide `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` when Supabase is configured. Apply `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL editor or with the Supabase CLI. The app is intentionally usable without these values; designs save to browser localStorage instead of claiming cloud persistence.

## Known MVP boundaries

Only Dragon Stone has interactive 3D rendering; the rest of the catalogue and Supabase client services are future work. Camera presets, model import/export, object rotation/scale gizmo modes, and full Konva editor remain the next milestone.
