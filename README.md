# A Thousand D’s, One You

A static birthday website. This project is the latest revision of the original design: original-color D-only portrait, no frame, softly scattered edges, responsive mobile and desktop layout, original cinematic reveal, touch/mouse ripples, automatic confetti, and a Replay reveal button. The removed save/confetti buttons and final portrait captions/footer remain removed.

## Project files

```
a-thousand-ds-source/
├── index.html          # Page content and birthday message
├── css/
│   └── styles.css      # Colors, typography, and responsive layout
├── js/
│   ├── portrait-data.js # Original-color RGB samples from the supplied photo
│   └── app.js          # Canvas portrait, reveal, touch ripples, and confetti
├── tests/
│   └── smoke.cjs       # Simulated logic tests (Node.js)
└── README.md
```

## Run locally

1. Extract the ZIP.
2. Open `index.html` in Chrome, Firefox, Edge, or Safari.
3. Click **Unwrap your surprise**.

No build command, npm package, server, framework, or network request is needed. For development, open the folder in VS Code; optionally use Live Server or run `python -m http.server 8000` in the project directory and visit `http://localhost:8000`.

## Customize

- **Birthday wish and heading:** edit the sections with IDs `intro` and `wish` in `index.html`.
- **Colors and layout:** edit `css/styles.css`. The color palette starts at `:root`; mobile layout rules are in the media queries.
- **Reveal timing:** edit `js/app.js`; the 6.5-second reveal duration is set by `t/6.5`.
- **Letter scatter / opacity:** edit the glyph-generation loop in `js/app.js`. Preserve the canvas dimensions and the 132 × 144 RGB sampling grid.
- **Portrait data:** `js/portrait-data.js` holds a Base64-encoded array with 57,024 RGB bytes (132 × 144 × 3). The original full-size photograph is not included; the samples are sufficient to draw the portrait.

## Hosting

It is a static site. Deploy the contents of this folder to any static host, or put them at the root of a GitHub Pages repository. Keep the relative paths intact. Once hosted, the page can be opened from a normal link on a phone.

Privacy: the embedded RGB sample data represents the supplied photograph and can be decoded by someone with access to the site's assets. Use restricted hosting or get her permission before making it public. There are no uploads, analytics, or external services in the page itself.

## Test

With Node.js installed, run:

```
node tests/smoke.cjs
```

The test checks the data length, resource paths, and simulated mobile and desktop reveal/replay logic. It does not replace a visual test in actual phone and desktop browsers.
