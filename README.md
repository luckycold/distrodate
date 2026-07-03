# DistroDate

DistroDate is a SwipeOS prototype for matching new Linux users with desktop
distros through a dating-app flow.

## What it does

- Starts with preference sliders that weight matching.
- Lets users swipe left/right/up through distro profile cards.
- Opens a mobile-friendly profile popup by tapping a card.
- Builds a short list, runs mock live-date rounds, and ranks final matches.
- Includes an Electron host, LAN phone UI, mock VM API, and firewall helper.

## Run it

```bash
npm install
npm run dev:web
```

Open the Vite URL, usually `http://localhost:5173`.

For the Electron shell:

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Notes

- VM launching is currently mocked.
- Profile images are local prototype assets in `public/distro-photos/` with
  source notes in `public/distro-photos/ATTRIBUTION.md`.
- `dist/`, `dist-electron/`, and `node_modules/` are generated and ignored.
