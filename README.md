# Raindrop Adventure

A water-cycle science game for Science Lagoon, for Grades 1 to 6. Drip the raindrop guides children through 60 missions, ten per grade, about weather, changes of state, the water cycle, island groundwater and safe water.

Every mission follows the same loop: **brief → predict → test → evidence → explain → new problem → discovery**. Hints come in three steps. A mission only counts as *Demonstrated* when the new problem is solved without hints.

> **Status: draft for review.** The curriculum mapping for every mission is *Proposed*. It still needs a Maldivian science educator to check it against the adopted NIE syllabus. The science wording is a draft. Some Grade 5–6 models, such as well salt risk and the dry-season lens, use simplified, invented relationships, and the game labels them that way.

## Run it

It's one self-contained HTML file with no server and no install. Fonts load from Google Fonts.

```sh
./build.sh            # writes dist/index.html and dist/raindrop-adventure.html
open dist/index.html  # or serve dist/ from any static host
```

- `dist/index.html` is the standalone page.
- `dist/raindrop-adventure.html` is the page body only, for hosts that wrap it in their own `<html>`/`<head>` (for example Claude Artifacts).

Progress is saved in the browser's `localStorage` under `scienceLagoon.games.raindropAdventure.v1`. It doesn't sync between devices. The game stores no names, voice or images.

## Source layout

`build.sh` joins these files in order into one page:

| File | What it holds |
|---|---|
| `src/head.html` | Title, fonts and all CSS. Colour tokens are on `:root`: a single light beach-lagoon theme, with fonts and card shapes from Atollingo/OceanHub. |
| `src/shell.html` | Page header, live region, `<main id="app">`, footer, start of the script. |
| `src/scene-kit.js` | The illustration kit: about 60 drawable pieces (sun, cloud, tank, lens cross-section…) and the scene renderer. |
| `src/engines.js` | The mission content contract (`M()` builder) and the five activity engines: `select`, `sort`, `sequence`, `diagram`, `experiment`. |
| `src/content/grade-N.js` | The ten missions for each grade, as data. |
| `src/state.js` | Saved records, validation of loaded data, step gates and progress indicators. |
| `src/views.js` | Overview, mission shell and the generic step screens. |
| `src/engine-screens.js` | The test and evidence screens for each engine. |
| `src/home.js` | The one-screen home page. |
| `src/page-art.js` | The image for each page: close-up, answer boards, before/after, notebook, postcard. |
| `src/controller.js` | Rendering, navigation and all click handling. |

### Adding or editing a mission

Missions are plain data passed to `M({...})` in `src/content/grade-N.js`. Each one has:
- `id`, `grade`, `title`, `concept` and `goal`
- the `scene`, a list of `[piece, x, y, scale, ...options]`
- `brief`, the `predict` question, and the `play` config for its engine
- `explain` claims and evidence, the `transfer` problem and the `idea`

Changing a mission's content means bumping its `contentVersion`. Saved attempts made under the old version are then kept for export and the child is offered a fresh attempt.

Completion is always worked out again from the saved answers and test results, never from stored flags, so edited save data can't skip a step.

## Test

```sh
npm i -D playwright   # once
./build.sh && node tests/playthrough.cjs
```

The test plays all 60 missions through the real interface in headless Chromium at phone width. It checks that:
- every mission reaches its discovery screen
- there are no script errors and no sideways scrolling
- every one of the 420 pages has an image, and no two are the same

## Science rules the game enforces

- Water vapour is invisible. Clouds are always shown and described as tiny droplets.
- Evaporation happens below boiling. A puddle never has to boil.
- More than one water-cycle route is accepted, such as land to sea or land into the ground.
- Clear, filtered or covered water never gets a "safe to drink" message.
- Decorative settings, like tank colour or peg colour, never change a result.
- Invented numbers are labelled as model examples.
