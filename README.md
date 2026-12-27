

# Run locally
Requires node version 22

    npm install
    npm run dev

# Running as an exhibit

The web server is on another computer, reached over the museum network. The app loads all
models and texts into memory once, at startup. Only some fonts are fetched later, when first used.

It retries downloads that fail or hang. If an animation still can't be loaded, the exhibit opens
without it and adds it once the server responds. The same goes for translation files: until one
loads, for example because of a typing error in it, its texts show as their key names.

It also recovers from graphics resets. Only if the browser doesn't restore the graphics does the
page reload, at most once in 24 hours. If a view stays black after that,
restart the browser, or it reloads by itself when the 24 hours are over.

None of this works before the page itself has loaded. The script that starts the browser must
wait until the server responds, for example:

    until curl -sf -o /dev/null "$APP_URL"; do sleep 2; done

The loading screen shows a log of everything the app writes to the browser console, errors
included. To see it later, press "Show log" below the 1080p exhibit area, next to the test buttons
(zoom the browser out or use a taller window). It covers the exhibit until "Hide log" is pressed or
nobody has touched the screen for 3 minutes. The last 5000 lines are kept in the browser, so they
survive reloads and restarts.

Add `&perf=true` to the URL to show rendering statistics.

----
---
# Models reference

## screen1 - Mugurkauls
## screen2 - Gavlaskauss
## screen3_1 - Krūšukurvis
## screen3_2 - Ekstremitātes


# Abinieki (frog.FBX)
### Mugurkauls
    spine1 - Vidukļa skriemeļi
    spine2 - Krustu skriemelis
    spine3 - Kakla skriemelis
    spine4 - Urostils - saaugušie astes skriemeļi

### Ekstremitātes
    limbs1 - Lāpstiņa
    limbs2 - Iegurņa kauli
    limbs3 - Augšdelma kauls
    limbs4 - Saaugušie spieķa kauls un elkoņa kauls
    limbs5 - Augšstilba kauls
    limbs6 - Saaugušie lielais lielakauls un mazais lielakauls
    limbs7 - Atslēgas kauls
    limbs8 - Plaukstas kauli
    limbs9 - Pēdas kauli

### Krūšukurvis
    ribs1 - Krūšu kauls

### Galvaskauss
    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums
    skull3 - Sejas nodalījums

 
# Zīdītāji (jackal.FBX)
### Mugurkauls
    spine1 - Kakla skriemeļi
    spine2 - Krūšu skriemeļi
    spine3 - Jostas skriemeļi
    spine4 - Krustu skriemeļi
    spine5 - Astes skriemeļi

### Ekstremitātes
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

### Krūšukurvis
    ribs1 - Ribas
    ribs2 - Krūšu kauls

### Galvaskauss
    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums
    skull3 - Sejas nodalījums

# Zivis (fish.FBX)
### Mugurkauls
    spine1 - Vidukļa skriemeļi
    spine2 - Astes skriemeļi

### Ekstremitātes
    limbs1 - Krūšu spura ar plecu joslu
    limbs2 - Vēdera spura ar iegurņa joslu
    limbs3 - Vēdera spura ar iegurņa joslu


### Krūšukurvis
    ribs1 - Ribas

### Galvaskauss
    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums

# Putni (pigeon.FBX)
### Mugurkauls
    spine1 - Kakla skriemeļi
    spine2 - Krūšu skriemeļi
    spine3 - Saliktais krustu kauls
    spine4 - Astes skriemeļi

### Ekstremitātes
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

### Krūšukurvis
    ribs1 - Ribas
    ribs2 - Krūšu kauls

### Galvaskauss
    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums

# Rāpuļi (lizard.FBX)
### Mugurkauls
    spine1 - Kakla skriemeļi
    spine2 - Krūšu un jostas skriemeļi
    spine3 - Krustu skriemeļi
    spine4 - Astes skriemeļi

### Ekstremitātes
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

    p-limbs1, p-limbs2, p-limbs3

### Krūšukurvis
    ribs1 - Ribas
    ribs2 - Krūšu kauls

### Galvaskauss
    skull1 - Smadzeņu nodalījums
    skull2 - Sejas nodalījums



# Translations

### Active points

Available keys
* title
* text
* imageUrl

screen1
* fish.activePoints.spine1
* fish.activePoints.spine2
* jackal.activePoints.spine1
* jackal.activePoints.spine2
* lizard.activePoints.spine1

screen2
* bird.activePoints.skull1
* fish.activePoints.skull1
* fish.activePoints.skull2
* fish.activePoints.skull3
* fish.activePoints.skull4
* frog.activePoints.skull1
* jackal.activePoints.skull1
* jackal.activePoints.skull2
* jackal.activePoints.skull3
* lizard.activePoints.skull1
* lizard.activePoints.skull2
* lizard.activePoints.skull3

screen3_1
* bird.activePoints.ribs1
* bird.activePoints.ribs2
* fish.activePoints.ribs1
* jackal.activePoints.ribs1
* lizard.activePoints.ribs1
* lizard.activePoints.ribs2

screen3_2
* bird.activePoints.limbs1
* bird.activePoints.limbs2
* fish.activePoints.limbs1
* frog.activePoints.limbs1
* frog.activePoints.limbs2
* jackal.activePoints.limbs1
* jackal.activePoints.limbs2
* jackal.activePoints.limbs3
* jackal.activePoints.limbs4
* lizard.activePoints.limbs1
* lizard.activePoints.limbs2
* lizard.activePoints.limbs3
