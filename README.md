# Sandbag & Signal

A 3D fortress-building and tactics game for PC, iPhone and iPad. Plain JavaScript modules, no build step.

- This folder is the whole game. On any HTTPS web host it is an installable app that also works offline.
- `js/data.js` holds every material, piece, weapon and unit value.
- `js/features.js` holds the status of the 395 design features.
- `sw.js` stores the game for offline play. Change `V` whenever files change.
- Keep the old icon file names (`icons/icon-*.png`, `apple-touch-icon.png`) when the icon changes: pages already open on a phone still ask for them.
- `js/air.js` flies the aircraft; `js/systems.js` holds tunnels, extra strikes, local people, trigger rules and the campaign.
- `js/defense.js` runs traps, lasers and countermeasures; `js/craft.js` food, watches, pipes, rails and squad jobs; `js/village.js` the village; `js/scene.js` visual detail; `js/extras.js` extra panels; `js/net.js` play for up to four over direct connections.
- `js/nav.js` finds targets, locks and flies the autopilot; `js/hud.js` draws the cockpit display; `js/under.js` galleries and sappers; `js/graph.js` the script editor; `js/more.js` missions, leases, inspections and viaducts; `js/library.js` their screens and the community library.
- `js/world.js` makes the ground at any size from 0.5 to 16 km; `js/maps.js` shapes the 25 newer maps, `js/mapset.js` their scenery and rules, `js/mapui.js` the New battle screen.
- `js/arsenal.js` holds special weapon effects and cruise missile routes; `js/theater.js` runs several enemy bases and factions; `js/theaterui.js` their folders and placement.
- `js/levels.js` finds ways across floors and stairs and builds the rail hub's station; `js/levelsui.js` shows one floor at a time; `js/gear.js` tracks magazines, grenades and dropped gear.
- `js/time.js`, `js/intel.js`, `js/tags.js`, `js/clarity.js`, `js/manual.js`, `js/advisor.js` and `js/puzzles.js` hold pausing, scouting reports, badges, search, the field manual, Cpl. Patch and the lessons.
- `js/power.js` holds the battery, heat and picture-size rules, `js/powerui.js` their screen; `js/comfort.js` keys, controllers, Pencil and bigger text; `js/measure.js` units and languages.
- `js/upkeep.js` runs repairs, the gap sweep, the timeline and sector copies; `js/contest.js` challenges, report cards, the rival and Ironman; `js/learn.js` explains losses, gives hints and records attacks; `js/share.js` packs scenarios into codes. Their screens are `js/upkeepui.js`, `js/contestui.js`, `js/recap.js` and `js/shareui.js`.
- `js/qr.js` draws QR codes, `js/director.js` runs the spectator camera, and `plan.html` with `js/plan.js` is the flat blueprint planner.
- `js/bake.js` bakes daylight shade; `js/packs.js` keeps ready-made maps; `js/cloud.js` syncs through the player's own GitHub gist; `js/seal.js` seals Ironman saves; `js/storeui.js` holds their screens.
- `js/voice.js` speaks the staff briefing into a WAV file; `js/clip.js` records the last 30 seconds as video; `js/words-*.js` are the languages; `js/native.js` talks to the iPhone and iPad app.
- `js/built.js` shapes buildings, towers and gun mounts; `js/elite.js` holds the special forces of both sides; `js/research.js` and `js/researchui.js` run the laboratory, and `js/future.js` shapes the machines it develops.
- `js/sessions.js` decides which saves belong to the same game, so each session shows as one row.
- `js/saves.js` keeps named saves in the browser's IndexedDB. Nothing is uploaded unless the player turns on syncing with their own GitHub account.
- The real-terrain tool in the Lab fetches public elevation tiles only when the player asks.
- Internet play is off until a player turns it on. It then asks public STUN servers (Google, Cloudflare) for the device's address. There is no game server.
- `library/index.json` holds the fortresses that come with the game.
- `test/all.sh` runs the rules tests. `node test/balance.mjs` plays the defense scenario.

Run it locally with `python3 -m http.server 8734`, then open http://localhost:8734.

## Challenge board

Players post results with the "Post a challenge score" form. `.github/workflows/score-check.yml` runs `tools/check-score.mjs` on each one: it recomputes the score, adds the label `score` if it is possible, and comments with the result. Only labeled scores show in the game, so remove the label to take one down. Delete the workflow file to approve scores by hand again.

## Community library

Players post fortresses as issues in this repository, using the "Share a fortress" form. An entry shows up in the game only after the owner of the repository adds the label `approved` to the issue. Thumbs-up reactions count as votes. Remove the label or close the issue to take an entry down.

## iPhone and iPad app

`ios/Sandbag.xcodeproj` is a small app around the same game. It adds real heat, battery and charger readings, vibration on iPhone, the device's own voice in saved briefings, and translation on the device (iOS 26, after downloading the language in the Translate app).

1. Open the project in Xcode and choose your Apple ID under Signing & Capabilities. A free one works.
2. If Xcode says the bundle identifier is taken, change it to one of your own.
3. Connect the iPhone or iPad and press Run.

With a free Apple ID the app works for 7 days, then press Run again. The web app has no such limit.
