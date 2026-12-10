# Nihongo Quest

Offline PWA for learning Japanese from kana to JLPT N4, for Indonesian speakers. Vite + React + TypeScript + Tailwind, progress stored in IndexedDB.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server on http://localhost:5173/nihongo-quest/ (also on your LAN IP) |
| `npm test` | Engine tests + content validation |
| `npm run validate:content` | Content validation only |
| `npm run build` / `npm run preview` | Production build and local preview (service worker active) |
| `npm run gen:kana` | Regenerate the Kana level JSON from `scripts/kana-data.mjs` |
| `npm run gen:icons` | Regenerate PWA icons |

## Content

All curriculum content is JSON in `src/content/`:

- `curriculum.json`: levels, stage order, titles, map glyphs.
- `<level>/<stage>.json`: one file per stage (`StageFile` schema in `src/content/schema.ts`), at least 25 questions; each attempt draws `drawCount`.
- `<level>/<level>-boss.json`: boss test sections that draw from the level's stages.

Adding or fixing questions means editing JSON only. `npm test` checks every file: schema, unique ids, answer among options, distractor notes matching options, boss pools large enough.

The Kana files are generated: edit `scripts/kana-data.mjs` and run `npm run gen:kana` (hand edits to `src/content/kana/*.json` are overwritten by the generator).

## Deploy (GitHub Pages)

The app is built for `https://<user>.github.io/nihongo-quest/` (`base` in `vite.config.ts`).

1. Create a GitHub repository named `nihongo-quest`.
2. Repository Settings → Pages → Source: **GitHub Actions**.
3. Push to `main`. `.github/workflows/deploy.yml` tests, builds and deploys.
