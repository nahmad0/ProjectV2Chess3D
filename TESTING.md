# Gambit Chess II verification

## What broke

The original V2 rasterizer filled an ImageData array but exported an untouched canvas. The [baseline Chrome screenshot](screenshots/before.png) shows only shadows. V2 now builds the pieces as meshes and uses a separate SVG board when WebGL is unavailable.

## Tested locally

The production server, Vite development server and standalone file were exercised in Chrome on Windows. Browser tests use Playwright and isolated game data. Headless WebGL used software rendering. The images below are captures from the app.

| Area | Result and evidence |
| --- | --- |
| Build | TypeScript, server compilation, Vite production build and standalone HTML generation passed on Node 24. Vitest passed 159 tests in 10 files. |
| 3D board | The renderer reported 32 objects at the initial position. Visual inspection confirmed all 32 pieces, six recognizable types, correct ranks and contrasting sides. [Board](screenshots/classic.png) and [camera](screenshots/camera.png). |
| Controls | Local players clicked e2 to e4 and dragged e7 to e5 in WebGL. Rotate and zoom controls changed the view. [Moves](screenshots/moves.png). |
| Rooms | Inspected [Grandmaster](screenshots/classic.png), [Wizard](screenshots/Wizard.png), [Halloween](screenshots/Halloween.png), [Medieval](screenshots/Medieval.png), [Inferno](screenshots/Inferno.png), [Frozen Kingdom](screenshots/Glacier.png) and [Royal](screenshots/Royal.png). |
| Presentation | Inspected the [menu](screenshots/menu.png), [mobile layout](screenshots/mobile.png), [tablet](screenshots/tablet.png) and [lobby](screenshots/lobby.png). Focus mode, collapsed sidebar, materials, effect settings, saved theme and restored local moves were exercised. |
| Bot and premoves | In Chrome, the real bot worker was held until a reply was queued. Escape and right-click canceled it. Requeuing Nf3 followed by Ng1 executed both moves across two replies. [Queue](screenshots/premove-queue.png) and [first reply](screenshots/premove-result.png). The offline worker initially stalled as a module under file URLs. Retesting the classic blob worker yielded e4 e5. |
| Online | Two independent persistent Chrome profiles joined a private room. Confirmed a queued move, Escape, discarded illegal pawn capture, locked analysis, draw offer, closed and reopened browser, forced server shutdown, automatic reconnect and continued play. Restored history and seats used the same isolated SQLite database. [After recovery](online-evidence/restored.png). |
| Data | Tests cover legal moves, third-party spectators, reconnect tokens, rematch seat swaps, archive recovery, clock handling and legacy storage. PGN browser tests imported five plies, rewound to the initial position, exported and parsed the result, and rejected an illegal line. |
| Study | All 50 main variations and example branches replayed legally. [Position analysis](screenshots/analysis.png), [practice](screenshots/practice.png), [countdown](screenshots/countdown.png) and [Halloween reveal](screenshots/cinematic.png). Chrome completed White’s practice line with automatic Black replies. |
| Celebrations | Clicked legal final moves in 2D fallback for +2, +3, +5, +9 and checkmate. Confirmed the corresponding titles and active turn after each material event. A separate 3D game produced [K.O. at +3](screenshots/knockout.png). Tests cover thresholds of both signs and castling and promotion validation. |
| Audio | Browser instrumentation confirmed playback of a local impact sample and all four numbered voice clips, creation of Web Audio score nodes, and no new sounds on a move after master mute. |
| Routing | HTTP checks passed at /healthz, /readyz and /chess/. The production test connected via /chess/ws. Chrome showed expected disconnects during intentional outages and WebGL diagnostics with graphics deliberately disabled. |
| Fallback | With WebGL disabled Chrome displayed 64 squares, visible pieces and playable moves. [2D fallback](screenshots/fallback.png). |

## Repeat the checks

With Google Chrome installed, run npm ci and both builds from [the launch guide](README-V2.md). Run these scripts one at a time from the V2 folder. They create isolated test databases or profiles. The screenshot scripts replace their own evidence images.

~~~powershell
npm.cmd test
node inspect.mjs
node inspect.mjs file
node materials.mjs
node checks.mjs
node celebrations.mjs
node server/online-browser.mjs --production
~~~

The last script starts and stops its own test server. Omit --production to test the Vite proxy. Keep ports 5284, 5378, 49721 and 49722 available.

## Limits

- The environment and pieces are original procedural game art. Shadows include an approximate contact occlusion texture. Reflections use a studio environment. Room detail and animation vary by quality setting. No hardware FPS claim, photorealism certification, load test or physical touchscreen test was made.
- Chrome displayed the reference Short’s poster but its playback time stayed at zero. The choreography follows the written description. The animation and sound are original or licensed. Variable announcements depend on browser voices. Listening quality and exact synchronization on speakers were not assessed.
- Stockfish is opt-in. The separate worker harness reached depth 13. The distributed build uses a labeled static estimate. Historical coverage is limited to sourced notes. See [study notes](STUDY.md).
- Special premove castling, promotion and all material and board combinations were not exhaustively exercised in the UI. The celebration test resumes saved positions one ply before the event.
- Docker Desktop’s daemon was unavailable. The manifests need site-specific registry and Gateway values. Container, PVC, Gateway, tunnel, TLS and live cluster operation remain unverified. No deployment was performed.
