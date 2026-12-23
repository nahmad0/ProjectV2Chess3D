# Gambit Chess II

## Play now

For a bot game, two players sharing one screen or a guided lesson, open **Play-Offline.html** in Chrome or Edge. The standalone page includes the board, rooms, sounds and bot worker. It needs no server. Keep the file at the same location to give the browser a chance to retain local saves. Storage for file URLs varies by browser.

For **online play**, extract the ZIP first. Install Node.js 24 with npm, then run **Play-Online.cmd** in Windows and open [the local lobby](http://localhost:4088/chess/). The launcher installs runtime packages from npm if absent. Leave the window open. Use two separate browser profiles to try both seats. An invitation with localhost in the link works only on the host computer. For other devices, both users must open the same reachable server URL.

1. Choose **Online room**, enter a name, select a side and time control, and turn off public listing for a private invitation.
2. Create the room and copy **Invite Link**. The second player opens the link and joins. Anyone with the invitation can claim the vacant seat. Keep it private.
3. After a restart, return in the same browser profile at the same address and choose **Resume online** or find the room under **Online → Resume game**. Changing host, scheme, port or browser profile changes which saved credentials are available. Clearing site data loses them. There is no account recovery service.
4. Timed online games keep running when a player disconnects or the server stops. The server stores games in SQLite. Preserve the database volume across upgrades.

## At the board

- Click a piece and a square, or drag. While waiting for a bot or opponent, enter one or more premoves. Right-click, press Escape or use the queue button to cancel. The first illegal move clears the rest of the queue.
- Shift-drag or middle-drag to orbit, scroll to zoom, and use the center camera button to reset. The camera list includes 2D. Loss of WebGL automatically switches the board to 2D.
- Use the sliders icon above the board to preview materials, quality, effects, music and ambience. Choose **Cinematic** for full effects, **Balanced** for smaller effects or **Competitive** to suppress celebrations. Sound On controls master mute. Settings controls effects and voice levels.
- Use the focus button to hide the panels and Escape to return. The knight logo opens the main menu. Arrow keys step through moves. End returns to live play.
- The material celebrations begin at 2, 3, 5 and 9 points. They never decide a game. A queen offer is inferred from a queen moving to a square and immediately being captured there without taking another queen. The game cannot infer intent.
- Choose **Halloween** and **Cinematic**, then open **Gambits**, search for Halloween and select the result. Watch through 4.Nxe5 and the reply. Use **Practice It** to play White with hints.
- **Position** shows analysis for the displayed move. Live online analysis is disabled. **Game history** imports single PGN games and provides a replay slider and export. Completed games are stored in this browser. Each of the local and bot modes retains one current game. Online seats support multiple rooms.

## Build from source

Run these commands in the project directory with Node.js 24.

~~~powershell
npm.cmd ci
npm.cmd run build:server
npm.cmd run build
npm.cmd test
npm.cmd run start:server
~~~

Open [the production build](http://localhost:8080/chess/). For development, use separate terminals for npm run dev:server and npm run dev and follow the Vite URL with /chess/. The production site lazy-loads Three.js. The build also generates a self-contained offline HTML file. Both builds can warn about bundle size. Node may print an experimental SQLite warning.

See [deployment instructions](k8s/README-K8S.md) for Docker, Gateway API, reverse tunnel routing, storage and scaling. See [study notes](STUDY.md) for sources and optional Stockfish installation, [testing](TESTING.md) for evidence and limits, and [licenses](LICENSES.md) for asset credits.
