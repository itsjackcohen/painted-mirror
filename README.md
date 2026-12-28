# The Painted Mirror

A mirror made of public-domain paintings. Make a face, strike a pose or bring a friend, and the painting whose people match takes your place.

Live at **[thepaintedmirror.com](https://www.thepaintedmirror.com)**. Made with ♥️ by Jack & Mateus.

It is a plain static site with no build step. Face and body reading (MediaPipe) run in the visitor's browser, and no picture ever leaves it. There are two pieces of server code. `api/scoop.mjs` opens the ice cream payment form. `api/wall.mjs` counts which paintings get matched, and needs a Redis database in `REDIS_URL`. It stores the painting, the time and how many people were in the picture, and nothing about who they were.

**The mirror**
- `index.html`, `style.css`, `app.js`: the page, its layout, the matching, the camera and the kept pictures
- `face.js`: turns a face into thirteen numbers (head turn, open mouth, smile, brows, eyes)
- `look.js`: hair, hat, beard and collar, measured against the person's own cheeks. It settles which of several equally good expressions to show
- `reader.js`, `track/`, `face/`: MediaPipe in the background, Apache License 2.0 (`licenses.txt`)
- `hall.js`: the line about what somebody just matched, how rare your own painting is, and the most wanted
- `moment.js`, `frame.js`, `brush.js`, `theme.js`: the finished picture, the gilt frame, the painted entrance, day and night

**The wooden man**
- `stage.js`, `acting.bin`: his walk-in; `film.js` and `walk-in*.mp4`: the same performance rendered in Blender, played where the line is quick enough
- `mannequin.js`, `mannequin.bin`: the live figure (three.js)

**The paintings**
- `p/`: the pictures
- `paintings.json`: one row per picture: painter, title, year, collection, link, brightness, and the measured body joints or face. `looks.json`: the same for `look.js`
- `split.mjs`: run `node split.mjs .` after changing either list. It writes `index.bin` and `words.json`, which are what the page loads, and `api/_ids.mjs`, the paintings that may be counted

To run it here: `npx serve` in this folder, then open the address it prints. Cameras need `localhost` or `https`.
