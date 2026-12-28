# Skeletons

A museum exhibit about animal skeletons. Visitors rotate 3D skeletons on touch screens, highlight
groups of bones and play animations. There are three screens, each 1920×1080, in Latvian and
English.

![The mammal skeleton on the Mugurkauls screen, with the thoracic vertebrae highlighted in orange](docs/screenshot.jpg)

Built with Vue, three.js and Vite.

## Run locally

Requires Node.js 22.18 or newer.

    npm install
    npm run dev

Then open one of the addresses below on the server that `npm run dev` prints.

## Screens and addresses

| Address | Opens |
|---|---|
| `index.html?screen1` | Mugurkauls (spine) |
| `index.html?screen2` | Galvaskauss (skull) |
| `index.html?screen3` | Ribas un ekstremitātes (ribs and limbs) |
| `index.html?animation` | Model preview, for testing |
| `index.html?clips` | Animation clips, for testing |

Without one of these names in the address, only an empty page with the navigation bar and the test
buttons opens.

Options to add to the end of an address:

| Option | What it does |
|---|---|
| `&debug=true` | Shows all active points, including those without a text |
| `&perf=true` | Shows rendering statistics, such as frames per second |

Both can also be switched with the [test buttons](#test-buttons-and-log).

## Build and release

| Command | What it does |
|---|---|
| `npm run build` | Raises the version and builds into `dist`, with the version and date in `dist/version.json` |
| `npm run build-action` | Builds into `dist` without changing the version |

`npm run build` also **creates a git commit and a version tag**, so commit your other changes first.

**Museum server:** it must serve the contents of `dist` from the root of its address, for example
`http://server/index.html?screen1`. A build made on GitHub expects to be under `/skeletons/`
instead, so don't use it there.

**GitHub Pages:** pushing a tag that starts with `v` builds and publishes the app
(`.github/workflows/deploy-pages.yml`).

`docker-compose.yml` is only for testing a build locally.

## Running as an exhibit

The web server is on another computer, reached over the museum network. The app loads all models
and texts into memory once, at startup. Only some fonts are fetched later, when first used.

### Starting the browser

The app can only recover from problems once the page itself has loaded. The script that starts the
browser must therefore wait until the server responds, for example:

    until curl -sf -o /dev/null "$APP_URL"; do sleep 2; done

### When something fails

- **Downloads** that fail or hang are retried. The exhibit doesn't open without the main skeletons.
  If an animation can't be loaded, the exhibit opens without it and adds it once the server
  responds.
- **Translation files** work the same way. Until one loads, for example because of a typing error in
  it, its texts show as their key names.
- **Graphics resets** are repaired without reloading the page. Only if the browser doesn't restore
  the graphics does the page reload, at most once in 24 hours. If a view stays black after that,
  restart the browser, or it reloads by itself when the 24 hours are over.

### When nobody uses it

After 3 minutes without a touch, the exhibit returns to its start view and to Latvian, and closes
the log. All points and statistics are hidden too, unless the address turns them on.

### Checking a new version on the exhibit computer

1. Open every animation with `&perf=true` in the address and check that it runs smoothly.
2. Leave screen 3 open for 24 hours and compare the browser's memory use at the start and end.

## Test buttons and log

The test buttons are below the 1080p exhibit area. To see them, zoom the browser out or use a taller
window.

| Button | What it does |
|---|---|
| Mugurkauls, Galvaskauss, Ribas un ekstremitātes | Opens that screen |
| LV, EN | Changes the language |
| Show log (switch) | Shows the log over the exhibit |
| Show all points (switch) | Shows all active points, including those without a text |
| Show statistics (switch) | Shows rendering statistics, such as frames per second |
| Reload translations | Loads the texts again, without restarting |
| Model preview, Animation clips | Opens the test pages |

The log contains everything the app writes to the browser console, errors included. The loading
screen shows the same log. The last 5000 lines are kept in the browser, separately for each address,
so they survive reloads and restarts.

## Texts and images

| File in `public/translations` | Texts |
|---|---|
| `common.json` | Animal names, hints and buttons |
| `screen1.json` | Mugurkauls |
| `screen2.json` | Galvaskauss |
| `screen3.json` | Ribas un ekstremitātes |

Each text has a Latvian (`lv`) and an English (`en`) version. If the English one is empty, the
Latvian one is shown. If both are empty, the key name is shown.

After changing a file, press **Reload translations**. A change made directly on the server must also
be made in `public/translations`, or the next build will overwrite it.

See [ACTIVE_POINTS.md](ACTIVE_POINTS.md) for how to add texts and images to active points, and for
the names of all points.

## 3D models

The source models are in `public/models`. The app loads the skeletons and animated models from
compressed copies in `public/models/optimized`. The scene files (`*-scene`) of the animations are
loaded directly from `public/models`, except those in `limbs`, which have compressed copies too.

After changing a source model that has a compressed copy, update the copy and commit both:

    npm run optimize-models                 # all models
    npm run optimize-models -- fish.FBX     # only one

To add a new model:

1. Add it to one of the lists at the top of `scripts/optimize-models.mjs` and run the command above.
2. Add the compressed file to the screen's list in `app/src/helpers`, for example
   `Screen1Assets.ts`. The five skeletons are in `MainModels.ts`.

## Bone reference

The names of the bones in the skeleton models, with their Latvian names in the app.

| Bones | Screen | Settings in `app/src/helpers` |
|---|---|---|
| Mugurkauls | 1 | `screen1` |
| Galvaskauss | 2 | `screen2` |
| Krūšukurvis | 3 | `screen3_1` |
| Ekstremitātes | 3 | `screen3_2` |

### Abinieki (frog.FBX)

#### Mugurkauls

    spine1 - Vidukļa skriemeļi
    spine2 - Krustu skriemelis
    spine3 - Kakla skriemelis
    spine4 - Urostils - saaugušie astes skriemeļi

#### Ekstremitātes

    limbs1 - Lāpstiņa
    limbs2 - Iegurņa kauli
    limbs3 - Augšdelma kauls
    limbs4 - Saaugušie spieķa kauls un elkoņa kauls
    limbs5 - Augšstilba kauls
    limbs6 - Saaugušie lielais lielakauls un mazais lielakauls
    limbs7 - Atslēgas kauls
    limbs8 - Plaukstas kauli
    limbs9 - Pēdas kauli

#### Krūšukurvis

    ribs1 - Krūšu kauls

#### Galvaskauss

    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums

### Zīdītāji (jackal.FBX)

#### Mugurkauls

    spine1 - Kakla skriemeļi
    spine2 - Krūšu skriemeļi
    spine3 - Jostas skriemeļi
    spine4 - Krustu skriemeļi
    spine5 - Astes skriemeļi

#### Ekstremitātes

    limbs1 - Iegurņa kauli
    limbs2 - Lāpstiņa
    limbs3 - Augšstilba kauls
    limbs4 - Augšdelma kauls
    limbs5 - Lielais lielakauls
    limbs6 - Mazais lielakauls
    limbs7 - Elkoņa kauls
    limbs8 - Spieķa kauls
    limbs9 - Pēdas kauli
    limbs10 - Plaukstas kauli

#### Krūšukurvis

    ribs1 - Ribas
    ribs2 - Krūšu kauls

#### Galvaskauss

    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums

### Zivis (fish.FBX)

#### Mugurkauls

    spine1 - Vidukļa skriemeļi
    spine2 - Astes skriemeļi

#### Ekstremitātes

    limbs1 - Krūšu spura ar plecu joslu
    limbs2 - Vēdera spura ar iegurņa joslu
    limbs3 - Vēdera spura ar iegurņa joslu

#### Krūšukurvis

    ribs1 - Ribas

#### Galvaskauss

    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums

### Putni (pigeon.FBX)

#### Mugurkauls

    spine1 - Kakla skriemeļi
    spine2 - Krūšu skriemeļi
    spine3 - Saliktais krustu kauls
    spine4 - Astes skriemeļi

#### Ekstremitātes

    limbs1 - Lāpstiņa
    limbs2 - Augšdelma kauls
    limbs3 - Spieķa kauls
    limbs4 - Elkoņa kauls
    limbs5 - Plaukstas kauli
    limbs6 - Atslēgas kauls
    limbs7 - Iegurņa kauli
    limbs8 - Augšstilba kauls
    limbs9 - Lielais lielakauls
    limbs10 - Mazais lielakauls
    limbs11 - Pēdas kauli

#### Krūšukurvis

    ribs1 - Ribas
    ribs2 - Krūšu kauls

#### Galvaskauss

    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums

### Rāpuļi (lizard.FBX)

#### Mugurkauls

    spine1 - Kakla skriemeļi
    spine2 - Krūšu un jostas skriemeļi
    spine3 - Krustu skriemeļi
    spine4 - Astes skriemeļi

#### Ekstremitātes

    limbs1 - Lāpstiņa
    limbs2 - Atslēgas kauls
    limbs3 - Iegurņa kauli
    limbs4 - Augšdelma kauls
    limbs5 - Elkoņa kauls
    limbs6 - Spieķa kauls
    limbs7 - Plaukstas kauli
    limbs8 - Augšstilba kauls
    limbs9 - Lielais lielakauls
    limbs10 - Mazais lielakauls
    limbs11 - Pēdas kauli

#### Krūšukurvis

    ribs1 - Ribas
    ribs2 - Krūšu kauls

#### Galvaskauss

    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums
