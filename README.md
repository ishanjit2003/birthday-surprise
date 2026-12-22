# In Full Bloom — Birthday Surprise

A fully local, dependency-free HTML/CSS/JavaScript canvas animation inspired by glowing floral particle art. It uses the photo-derived color samples from the previous birthday project, not an original photograph file.

## Animation sequence

- 0–2.2 s: glowing ASCII characters gather into a nine-bloom mixed bouquet (roses, sunflowers, lilies, tulips, daisies and orchids).
- 0–7.4 s: the perspective camera completes a 360-degree orbit as the flowers form and bloom.
- 7.4–12.2 s: a slow 4.8-second staggered breakup and fall of the ASCII characters, with short vibration cues on supported hardware.
- 12.2–18.4 s: over 6.2 seconds, the characters transform into D letters and progressively settle from top to bottom into the original-colour portrait, accompanied by brief vibration cues.
- 18.4 s: a stationary, frameless portrait made only of uppercase D letters, plus the birthday message and automatic confetti. Three amber, pink and blue ASCII butterflies fly around both the bouquet and the final portrait, with independently flapping wings. They remain animated after the reveal (or stationary with reduced motion).

The bouquet uses 34,008 procedural ASCII samples, including 15,000 extra fine-detail glyphs for individually sculpted petals, seed spirals, stamens, veins, freckling and leaf textures. The detail-only glyphs disperse and fade as the original portrait forms. An adaptive drawing budget lowers the extra detail on slower devices. The flowers use actual ASCII character glyphs, and the final portrait uses the exact positions, colours and opacity of the previous D-letter design. Mobile uses fewer moving glyphs during the bouquet phase for performance, but retains every final portrait sample. It honors reduced-motion preferences.

## Run / deploy

Open index.html in a browser, or upload the contents of this folder (index.html, css/, js/, assets/) to your existing GitHub Pages repository root. For your friend's privacy, remember that the embedded portrait samples can be decoded by anyone with access to the code.

## Customize

- index.html: intro and birthday message.
- css/styles.css: visual styling and responsive layout.
- js/animation.js: particle geometry, timing (FORM, ORBIT, BREAK, ASSEMBLE), camera, and portrait rendering.
- js/portrait-data.js: 132 × 144 RGB sample grid derived from her supplied photograph.

## Music

A 31-second excerpt (starting at 0:26) of your supplied Girls Like You recording fades in and out. The first chorus is intended to coincide approximately with the D-letter formation; the music continues briefly after the birthday wish appears. Playback starts only on the opening tap, as required by most mobile browsers. The small music icon allows pausing or resuming; replay restarts the excerpt unless music has been paused. The site still works if audio is blocked or fails.

- assets/birthday-music.mp3: the trimmed audio with built-in fades. It is the only audio shipped.

No installation, backend, API, or external assets are needed. Only publish the recording and photo-derived portrait if you have the necessary permission.

Haptics use the browser Vibration API after the start-button interaction. They are optional, subject to browser/device support, and stop when hidden, skipped or replayed. Unsupported devices receive the visual light pulses only.
