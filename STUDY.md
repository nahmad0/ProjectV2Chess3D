# Study and review

Open Gambits, search by name or ECO, then select a line. Preview plays the example, Practice asks you to play the offering side, and Hint marks the move. Expand Defense & key squares to compare another legal reply. The material figure shows the largest deficit for that side across the whole example, including temporary exchanges.

Open Position while reviewing a game to inspect the selected turn. Attacks and defenders use geometric control, so pinned pieces count. The unranked sample moves prioritize checks and captures. The static estimate uses the local piece and square tables. Online play locks the analysis panel until the result is known.

## Sources and verification

The 50 lines use the [Lichess chess openings database](https://github.com/lichess-org/chess-openings) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The Blackmar-Diemer trigger stops before Nf6, and the Danish double sacrifice stops before cxb2 in the Schlechter Defense. The remaining 48 match database positions by exact move order. Budapest begins at A51.

Coaching, difficulty labels and alternative branches are instructional examples. Run npm test -- src/gambits to replay each sample and alternative with chess.js. Historical notes are limited to sourced material including [Bryan Smith’s account of Captain Evans](https://www.chess.com/article/view/the-evans-gambit-a-history).

## Optional local Stockfish

The ZIP omits Stockfish binaries. To use the [Stockfish.js 19 lite single-threaded build](https://github.com/nmrugg/stockfish.js) locally, run these PowerShell commands from the V2 directory. The npm archive requires about 162 MB of temporary space.

~~~powershell
$work = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
npm.cmd pack stockfish@19.0.2 --pack-destination $work.FullName
tar -xf (Join-Path $work.FullName 'stockfish-19.0.2.tgz') -C $work.FullName package/bin/stockfish-19-lite-single.js package/bin/stockfish-19-lite-single.wasm package/Copying.txt
New-Item -ItemType Directory -Force -Path public/engine
Copy-Item "$work/package/bin/stockfish-19-lite-single.*" public/engine/
Copy-Item "$work/package/Copying.txt" public/engine/
$env:VITE_STOCKFISH='1'
npm.cmd run dev
~~~

Keep the variable set for a production build if you want this worker in that build. Serve the JS and WASM files over HTTP with appropriate MIME types. The single-file offline page skips the worker. Open Position on a local match served over HTTP to see depth, evaluation from White’s perspective and the first six plies. The worker stops at depth 13 or after 15 seconds. Changing position, closing analysis or entering online play terminates it.

Stockfish.js is GPLv3. If you redistribute an engine-enabled build, retain its notices and license and provide the exact corresponding source, build scripts and required files under the GPL. See [Stockfish distribution guidance](https://stockfishchess.org/download/).

## Opening references

| Lesson | ECO | Lichess entry |
|---|---|---|
| Queen's Gambit | D06 | Queen's Gambit |
| King's Gambit | C30 | King's Gambit |
| Stafford Gambit | C42 | Petrov's Defense: Stafford Gambit |
| Fried Liver Attack | C57 | Italian Game: Two Knights Defense, Fried Liver Attack |
| Englund Gambit | A40 | Englund Gambit |
| Evans Gambit | C51 | Italian Game: Evans Gambit |
| Danish Gambit | C21 | Danish Gambit |
| Budapest Gambit | A51 | Indian Defense: Budapest Gambit |
| Benko Gambit | A57 | Benko Gambit |
| Scotch Gambit | C44 | Scotch Game: Scotch Gambit |
| Traxler Counterattack | C57 | Italian Game: Two Knights Defense, Traxler Counterattack |
| Halloween Gambit | C47 | Four Knights Game: Halloween Gambit |
| Smith-Morra Gambit | B21 | Sicilian Defense: Smith-Morra Gambit |
| Blackmar-Diemer Gambit | D00 | Blackmar-Diemer Gambit |
| Elephant Gambit | C40 | Elephant Gambit |
| Vienna Gambit | C29 | Vienna Game: Vienna Gambit |
| Albin Countergambit | D08 | Queen's Gambit Declined: Albin Countergambit |
| Falkbeer Countergambit | C31 | King's Gambit Declined: Falkbeer Countergambit |
| Latvian Gambit | C40 | Latvian Gambit |
| Göring Gambit | C44 | Scotch Game: Göring Gambit |
| Wing Gambit | B20 | Sicilian Defense: Wing Gambit |
| Icelandic Gambit | B01 | Scandinavian Defense: Icelandic-Palme Gambit |
| Marshall Attack | C89 | Ruy Lopez: Marshall Attack |
| From's Gambit | A02 | Bird Opening: From's Gambit |
| Danish Gambit · Double sacrifice | C21 | Danish Gambit Accepted: Schlechter Defense |
| Milner-Barry Gambit | C02 | French Defense: Advance Variation, Milner-Barry Gambit |
| Blumenfeld Countergambit | E10 | Blumenfeld Countergambit |
| Grob Gambit | A00 | Grob Opening: Grob Gambit |
| Lisitsyn Gambit | A04 | Zukertort Opening: Lisitsyn Gambit |
| Tennison Gambit | A06 | Zukertort Opening: Tennison Gambit |
| English Wing Gambit | A30 | English Opening: Wing Gambit |
| Budapest · Fajarowicz Defense | A51 | Indian Defense: Budapest Gambit Accepted, Fajarowicz Defense |
| Staunton Gambit | A82 | Dutch Defense: Staunton Gambit |
| Portuguese Gambit | B01 | Scandinavian Defense: Portuguese Gambit |
| Sicilian · Tal Gambit | B21 | Sicilian Defense: McDonnell Attack, Tal Gambit |
| French Wing Gambit | C00 | French Defense: Wing Gambit |
| Boden-Kieseritzky Gambit | C27 | Bishop's Opening: Boden-Kieseritzky Gambit |
| Muzio Gambit | C37 | King's Gambit Accepted: Muzio Gambit, Wild Muzio Gambit |
| Allgaier Gambit | C39 | King's Gambit Accepted: Allgaier Gambit |
| Kieseritzky Gambit | C39 | King's Gambit Accepted: Kieseritzky Gambit |
| Cochrane Gambit | C42 | Petrov's Defense: Cochrane Gambit |
| Belgrade Gambit | C47 | Four Knights Game: Scotch Variation, Belgrade Gambit |
| Jerome Gambit | C50 | Italian Game: Jerome Gambit |
| Nakhmanson Gambit | C56 | Italian Game: Scotch Gambit, Nakhmanson Gambit |
| Max Lange Attack | C56 | Italian Game: Two Knights Defense, Max Lange Attack |
| Schliemann Defense | C63 | Ruy Lopez: Schliemann Defense |
| Spanish Wing Gambit | C64 | Ruy Lopez: Classical Variation, Spanish Wing Gambit |
| Hübsch Gambit | D00 | Queen's Pawn Game: Hübsch Gambit |
| Slav · Winawer Countergambit | D10 | Slav Defense: Winawer Countergambit |
| Semi-Slav · Marshall Gambit | D31 | Semi-Slav Defense: Marshall Gambit |
