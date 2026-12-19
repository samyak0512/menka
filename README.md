# Menka Universe — Static HTML Edition

A static, mobile-first HTML/CSS/JavaScript version of the supplied Menka Universe project.

## Included
- Animated double-door entrance
- Four memory chapters and a scroll-driven corridor
- 194 photographs in the galleries and Wall of Fame
- Samyak FM with five supplied MP3 tracks and queue controls
- Hidden chapter navigation, scroll progress and secret note
- Responsive layouts, touch-sized controls, keyboard Escape support
- GSAP + ScrollTrigger corridor parallax (loaded from CDN), with CSS/IntersectionObserver fallback

## Run locally
Because the page loads `data.json` with `fetch`, open it through a local server rather than double-clicking `index.html`.
- Python: `python -m http.server 8000`
- Then visit `http://localhost:8000`

No Node.js, npm, React, Next.js or build step is required.

## Deploy
Upload the contents of this folder to GitHub Pages, Netlify, Hostinger or any static web host. Keep `index.html`, `style.css`, `app.js`, `data.json`, and the `assets` folder together.

## Videos
The supplied ZIP contains no actual video media files. The video chapter now remains visible and displays a placeholder explaining where to add clips. Add video files under `assets/videos/` and matching entries to `data.json` to activate playback.

## Notes
GSAP is loaded from a CDN, so the enhanced scroll parallax needs an internet connection. The core experience and CSS reveal fallback work without GSAP. Music playback starts only after the visitor presses Play, as required by mobile browser autoplay policies.
