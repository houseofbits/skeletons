# Adding texts to active points

Active points are the numbered circles on an open skeleton. Tapping one opens a panel with a title
and a text.

The points are already placed in the 3D models. **A point appears once it has a text**, so all you
need to do is add texts to the translation files.

## 1. Find the point

To see all points, including those without a text, turn on **Show all points** below the exhibit area,
or add `&debug=true` to the address:

    index.html?screen1&debug=true

Open an animal and note the number on the circle. Then find its name in the
[list below](#all-active-points).

## 2. Add the text

Open the translation file for the screen:

| Screen | File |
|---|---|
| `screen1` Mugurkauls | `public/translations/screen1.json` |
| `screen2` Galvaskauss | `public/translations/screen2.json` |
| `screen3` Ribas un ekstremitātes | `public/translations/screen3.json` |

Add `.title` and `.text` to the point's name:

```json
"fish.activePoints.spine1.title": {
    "lv": "Virsraksts latviski",
    "en": "Title in English"
},
"fish.activePoints.spine1.text": {
    "lv": "Teksts latviski.",
    "en": "Text in English."
},
```

| Ending | Needed? | What it does |
|---|---|---|
| `.text` | Yes | The main text. Without it the point stays hidden. |
| `.title` | No | A bold heading above the text |
| `.imageUrl` | No | An image to the left of the text |

Some points already have an empty `.text` entry in the file. Fill that in instead of adding a second
one, because only the last of two identical names is used.

**Languages**
- If the English text is empty, the Latvian one is shown.
- If the Latvian text is empty, the point is hidden in Latvian, so always fill in Latvian.

**Images**
- Put the file in `public/img` and give its path without `public`:

  ```json
  "fish.activePoints.spine1.imageUrl": {
      "lv": "img/fish-spine.jpg"
  },
  ```
- The Latvian image is used for both languages. Add `"en"` only if English needs a different one.
- Images are shown at their own size, up to 800×600 pixels. Larger ones are scaled down.

**Formatting**
- New line: `<br>`. Bold: `<strong>text</strong>`.
- Keep each text on one line in the file.
- Write a straight quote inside a text as `\"`. Latvian quotes „ ” need nothing special.
- Put a comma after every entry except the last one in the file.

## 3. Check it

1. Save the file and press **Reload translations** below the exhibit area. To see the button, zoom
   the browser out or use a window taller than 1080 px.
2. Turn **Show all points** off, open the animal and tap the point. Check both languages.

If nothing changed, turn on **Show log**. A typing error in the file appears there as
`Error loading translations from …`, and the old texts stay until it is fixed.
A wrong image path appears as `Failed to load …`.

## Changing texts on the exhibit

The exhibit uses the `translations` folder on the web server, which is copied from
`public/translations` when the app is built.

- For a quick change, edit the file on the server and press **Reload translations** on each kiosk
  that shows it.
- New images go in the `img` folder next to `translations`.
- Make the same changes in `public`, or the next build will overwrite it.

## All active points

The number is the one shown on the circle.

### `screen1.json`: Mugurkauls

| Animal | No. | Name |
|---|---|---|
| Fish | 1 | `fish.activePoints.spine1` |
| Fish | 2 | `fish.activePoints.spine2` |
| Lizard | 1 | `lizard.activePoints.spine1` |
| Jackal | 1 | `jackal.activePoints.spine1` |
| Jackal | 2 | `jackal.activePoints.spine2` |

### `screen2.json`: Galvaskauss

| Animal | No. | Name |
|---|---|---|
| Fish | 1 | `fish.activePoints.skull1` |
| Fish | 2 | `fish.activePoints.skull2` |
| Fish | 3 | `fish.activePoints.skull3` |
| Fish | 4 | `fish.activePoints.skull4` |
| Frog | 1 | `frog.activePoints.skull1` |
| Lizard | 1 | `lizard.activePoints.skull1` |
| Lizard | 2 | `lizard.activePoints.skull2` |
| Lizard | 3 | `lizard.activePoints.skull3` |
| Bird | 1 | `bird.activePoints.skull1` |
| Jackal | 1 | `jackal.activePoints.skull1` |
| Jackal | 2 | `jackal.activePoints.skull2` |
| Jackal | 3 | `jackal.activePoints.skull3` |

### `screen3.json`: Ribas

| Animal | No. | Name |
|---|---|---|
| Fish | 1 | `fish.activePoints.ribs1` |
| Frog | 1 | `frog.activePoints.ribs1` |
| Lizard | 1 | `lizard.activePoints.ribs1` |
| Lizard | 2 | `lizard.activePoints.ribs2` |
| Bird | 1 | `bird.activePoints.ribs1` |
| Bird | 2 | `bird.activePoints.ribs2` |
| Jackal | 1 | `jackal.activePoints.ribs1` |

### `screen3.json`: Ekstremitātes

| Animal | No. | Name |
|---|---|---|
| Fish | 1 | `fish.activePoints.limbs1` |
| Frog | 1 | `frog.activePoints.limbs1` |
| Frog | 2 | `frog.activePoints.limbs2` |
| Lizard | 1 | `lizard.activePoints.limbs1` |
| Lizard | 2 | `lizard.activePoints.limbs2` |
| Lizard | 3 | `lizard.activePoints.limbs3` |
| Bird | 1 | `bird.activePoints.limbs1` |
| Bird | 2 | `bird.activePoints.limbs2` |
| Bird | 3 | `bird.activePoints.limbs3` |
| Jackal | 1 | `jackal.activePoints.limbs1` |
| Jackal | 2 | `jackal.activePoints.limbs2` |
| Jackal | 3 | `jackal.activePoints.limbs3` |
| Jackal | 4 | `jackal.activePoints.limbs4` |
