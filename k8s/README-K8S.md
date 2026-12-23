# Running Gambit Chess under /chess/

Use Node 24 and npm. The server uses Node’s built-in SQLite module, which can print an experimental warning. Build from the V2 directory.

```sh
npm ci
npm run build
npm run build:server
npm run start:server
```

Visit http://localhost:8080/chess/ and use Online. The same process serves the frontend, WebSocket at /chess/ws and /healthz and /readyz probes. The root redirects to /chess/ and preserves invitation parameters. In development, run npm run dev:server and npm run dev in separate terminals.

## Docker

```sh
docker build -t gambitchess:v2 .
docker run --rm -p 127.0.0.1:8080:8080 -v gambit-rooms:/app/.data gambitchess:v2
```

The image runs as UID 1000. Keep the named volume when replacing the container. A bind mount must be writable by UID 1000. To verify recovery, start a private room in one browser profile, join its link in another, play a move, then restart the container using the same volume. Reopen Online and choose the room in Resume game. Verify the move, names, colors, time and offered draw. Timed games continue during disconnection and downtime.

## Kubernetes with Gateway API

These instructions are for the cluster operator. Confirm permission and the intended context before running them. Publish the image to a registry accessible to the cluster, then replace YOUR_REGISTRY/gambitchess:latest in deployment.yaml with its immutable image reference. Edit parentRefs in httproute.yaml to match the installed Gateway and namespace. The Gateway listener must allow routes from the gambitchess namespace and support WebSocket upgrades. Restrict the route with spec.hostnames if using a shared listener. Use a TLS listener for public traffic and set ALLOWED_ORIGIN to the exact HTTPS origin, without a trailing slash or path.

The claim uses the default storage class. Choose persistent block storage that supports SQLite locking, with a filesystem writable by fsGroup 1000. Review quota and the storage class before applying.

```sh
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/storage.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/httproute.yaml
kubectl -n gambitchess rollout status deployment/gambitchess
kubectl -n gambitchess describe httproute gambitchess
kubectl -n gambitchess get pvc gambitchess-rooms
```

Verify the route shows Accepted and ResolvedRefs and the claim is Bound. Preserve the /chess prefix through the gateway and any existing reverse SSH tunnel. Forward HTTP and WebSocket traffic to the same listener, preserve the routed Host and allow idle timeouts longer than the 30-second server heartbeat. Check /chess/readyz, load /chess/ and confirm an HTTP 101 upgrade at /chess/ws. The legacy ingress.yaml is an alternative for separate nginx installations only. Do not apply the entire directory.

## State and limits

- PORT defaults to 8080. DIST_DIR defaults to dist. VITE_WS_URL is an optional build-time override when a separate server is required.
- ROOM_DB selects the SQLite file, normally .data/rooms.sqlite. The deployment sets /data/rooms.sqlite. ROOM_FILE selects a previous JSON store for one-time migration into an empty database. If only ROOM_FILE is set the SQLite filename is that path plus .sqlite. With neither variable set, migration checks .data/rooms.json. Back up the original before migration and restrict access because legacy JSON contains seat credentials.
- Each change is committed before acknowledgment. The database stores per-room seat token digests. The browser keeps the corresponding random credentials in local storage for the exact scheme, host and port. Anyone with access to that browser profile can play its seats. Clearing site data loses recovery access. Private invitations contain room codes only. The first guest claims the open seat, and later visitors can watch.
- MAX_ROOMS limits in-memory tables to 500 by default. ROOM_TTL_MINUTES defaults to 10080 and evicts disconnected tables from RAM only. Finished tables can leave RAM after ten minutes. Rejoining loads records from disk. Public waiting tables are listed while the host is online.
- Monitor free space. Records stay on disk until an operator archives them. Back up the database with the SQLite online backup API or stop the sole writer before copying the volume. Protect backups and never commit them.
- Keep replicas at one and strategy Recreate. For additional replicas, migrate room state to a shared transactional database with per-room version checks, route commands to a single authoritative clock owner per game, and publish updates to WebSocket gateways using a message broker. Test simultaneous reconnects and owner failover before scaling.

## Browser regression test

With Google Chrome installed and the server compiled, run `node server/online-browser.mjs` from V2. It starts its own Vite server and backend on ports 49722 and 49721, creates temporary Chrome profiles and an isolated SQLite database, exercises two seats, and intentionally terminates and restarts its own server. Temporary WebSocket disconnect logs are expected during the interruption. Captures go in online-evidence. Set CHROME_CHANNEL to msedge for Edge or SHOTS to choose an output directory.
