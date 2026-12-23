import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
};

/**
 * Minimal, hardened static file server for the compiled Vite SPA (`dist/`).
 * Guards against path traversal and falls back to `index.html` for client routes.
 */
export function createStaticHandler(distDir: string) {
  const root = resolve(distDir);
  const indexHtml = join(root, 'index.html');

  return (req: IncomingMessage, res: ServerResponse): void => {
    const rawUrl = (req.url ?? '/').split('?')[0];
    let decoded = '/';
    try {
      decoded = decodeURIComponent(rawUrl);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    const relative = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
    const candidate = resolve(root, relative);

    if (candidate !== root && !candidate.startsWith(root + sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    let filePath = candidate;
    const isFile = existsSync(filePath) && statSync(filePath).isFile();

    if (!isFile && rawUrl.startsWith('/assets/')) {
      res.writeHead(404);
      res.end('Asset not found');
      return;
    }
    if (!isFile) {
      // SPA fallback so deep links like /?room=ABC123 always load the React app
      if (!existsSync(indexHtml)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Frontend build not found. Run npm run build first.');
        return;
      }
      filePath = indexHtml;
    }

    const ext = extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const isImmutableAsset = rawUrl.startsWith('/assets/');

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isImmutableAsset
        ? 'public, max-age=31536000, immutable'
        : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(filePath).pipe(res);
  };
}
