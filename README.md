# Painted mirror

A mirror made of public-domain paintings. Make a face, strike a pose or bring a friend, and the painting whose people match takes your place.

It is a plain static site with no build step. The one bit of server code, `api/scoop.mjs`, opens the till for the ice cream card. Body and face reading (MediaPipe) run in the visitor's browser, and no picture ever leaves it.

- `index.html`, `style.css`, `app.js`: the mirror
- `face.js`: turns face landmarks into thirteen numbers (head turn, open mouth, smile, brows, eyes)
- `about.html`: how it works, privacy, and the full list of paintings
- `paintings.json`: one row per picture: painter, title, year, collection, link, brightness, and the measured body joints or face
- `p/`: the pictures, 880 pixels tall
- `track/`, `face/`: MediaPipe, Apache License 2.0 (`licenses.txt`)

To run it here: `npx serve` in this folder, then open the address it prints. Cameras need `localhost` or `https`.
