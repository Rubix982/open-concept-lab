# The island

A small 3D island you walk around in the browser. Each building holds one project. Going inside opens a dialogue column on the right where skills speak up as voices. Reading raises the visitor's skills, and higher skills unlock harder questions at other buildings. Open questions the visitor finds collect in a notebook. The scene is run through a painted-look filter.

![The island](docs/island.jpg)

![Inside the Archive](docs/archive.jpg)

## Run it

```bash
npm install
npm run dev          # opens on http://localhost:5173
```

Build a static copy (goes to `dist/`, works from any folder or subpath):

```bash
npm run build
npm run preview      # serves dist/ on http://localhost:4173
```

## Controls

WASD or arrow keys, or click the ground, to walk. Click a building to walk to its door, or press E at the door. 1–9 picks a dialogue choice, Esc closes it, N opens the notebook, P switches the painted look off and on, and the scroll wheel zooms.

## Changing what it says

All dialogue is in `src/dialogue/story.ink`, written in [ink](https://www.inklestudios.com/ink/). You can edit it as text or in Inky, inkle's free editor. The conventions the page understands are listed at the top of that file. After editing, run:

```bash
npm run check:ink
```

It compiles the story, plays every building through, and fails if a question can't be reached or if `QUESTION_TOTAL` in `src/content.ts` is wrong.

The project text is quoted from each project's `plan.md` and thread ledger as of 2026-12-12. It doesn't update itself.

Links, skill names and colours, and building positions are in `src/content.ts`.

## Where things are

| File | What it does |
|---|---|
| `src/dialogue/story.ink` | every word of dialogue |
| `src/content.ts` | skills, links, building positions |
| `src/world/Island.tsx` | ground, water, trees, paths, lamps |
| `src/world/Landmarks.tsx` | the three buildings |
| `src/world/Player.tsx` | walking, collisions, camera |
| `src/world/PaintSurfaces.tsx` | uneven paint on every surface |
| `src/world/Painterly.tsx` | the filter that turns it into strokes, and the colour grade |
| `scripts/shoot.mjs` | drives the built page in Chromium and saves screenshots to `shots/` |

## Rough edges

- The art is placeholder: boxes, cones and cylinders. The painted filter hides some of that, not all.
- The filter is a plain Kuwahara filter, so the strokes have no direction. A direction-following (anisotropic) version would look more like brushwork.
- There is no pathfinding. Clicking far behind a building can leave the walker stuck against it, and it gives up after a moment.
- Phones work for tapping to walk, but the layout isn't tuned for small screens.
- "Plain version" links to the site's research page, which has the same projects without the island.
- Sound, a title screen and the site's own address are not set up.
