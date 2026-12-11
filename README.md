# devfazle — portfolio

A personal portfolio for **Muhammad Fazle Rabby**, full-stack PHP/Laravel developer.
Everything is hand-built with HTML, CSS and vanilla JavaScript — no framework, no build
step, no trackers.

## Run it

Double-click `index.html`, or from this folder:

```powershell
start index.html
```

For a local server (optional — needs only Node, no installs):

```powershell
node serve.mjs          # http://localhost:8000
node serve.mjs 3000     # pick another port
```

Deploy the folder as-is to GitHub Pages, Netlify, Cloudflare Pages, or any static host.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | All content and page structure |
| `styles.css` | Design system, layout, animation, responsive and print styles |
| `script.js` | Canvas ambience, typed terminal, reveals, tilt, scan mode, clock |
| `game.js` | the.auditor — the 40-second anomaly-hunting mini-game |
| `serve.mjs` | Tiny zero-dependency local preview server |
| `favicon.svg` | Monogram favicon |

## Things to try

- **Scan mode** (reticle button in the nav) — overlays a faux computer-vision
  annotation layer on the page, complete with labels and confidence scores. It updates
  live as you scroll.
- **Theme toggle** — night mode and a warm paper mode. The choice is stored locally.
- **The terminal** types out a JSON profile extracted from the CV. It starts when it
  scrolls into view.
- **Hover the cards** — pointer-tracked glow, a little perspective tilt, magnetic buttons.
- **Play "the.auditor"** — a 40-second drill in the break-room section. Each mini
  document has three fields and one corrupted value; spot it to score, buy time and build
  a multiplier. Keyboard `1`–`3` works too, and your best score is stored locally.
- **Live Dhaka clock** in the contact panel.
- Reduced-motion preferences are respected throughout.

## Customising

- Content lives directly in `index.html`.
- Colors and type tokens are at the top of `styles.css` under `:root` /
  `[data-theme="light"]`.
- Fonts: Instrument Serif, Inter Tight and JetBrains Mono via Google Fonts. Replace the
  `<link>` in the head to change them.
- The `data-scan` attributes control what the annotation layer detects. Add
  `data-scan="your.label"` to any element.
- Project links are intentionally absent — the case cards describe work, they don't
  pretend to link to private client systems. Add links if public demos exist.

## Notes

The content is based on the supplied CV. The scan-mode confidence values and terminal
output are stylistic UI, not measured metrics. The auditor generates its own practice
documents in the browser — no real records are used. No invented user numbers, revenue
claims or client logos are used.
