# Sandbag & Signal

A 3D fortress-building and tactics game for PC, iPhone and iPad. Plain JavaScript modules, no build step.

- This folder is the whole game. On any HTTPS web host it is an installable app that also works offline.
- `js/data.js` holds every material, piece, weapon and unit value.
- `js/features.js` holds the status of the 205 design features.
- `sw.js` stores the game for offline play. Change `V` whenever files change.
- `test/all.sh` runs the rules tests. `node test/balance.mjs` plays the defence scenario.

Run it locally with `python3 -m http.server 8734`, then open http://localhost:8734.
