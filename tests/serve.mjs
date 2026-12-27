// A small static server for the page. With XENCORE and XENSOUND set, the page gets those builds instead of the published ones.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SWAP = { 'https://nickvuci.github.io/XenCore/lib/xen-tune-core.browser.js': ['/__xencore.js', process.env.XENCORE], 'https://nickvuci.github.io/XenSound/lib/xensound.browser.js': ['/__xensound.js', process.env.XENSOUND] };

export const serve = (port = 0) => new Promise(done => {
  const s = http.createServer(async (q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    try {
      const lib = Object.values(SWAP).find(([path, file]) => path === p && file);
      let body = await readFile(lib ? lib[1] : join(ROOT, normalize(p)));
      if (p.endsWith('.html')) { body = body.toString(); for (const [url, [path, file]] of Object.entries(SWAP)) if (file) body = body.replaceAll(url, path); }
      r.writeHead(200, { 'Content-Type': TYPE[extname(p)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(body);
    } catch { r.writeHead(404); r.end('Not found'); }
  }).listen(port, '127.0.0.1', () => done({ port: s.address().port, close: () => s.close() }));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) { const { port } = await serve(+process.env.PORT || 8000); console.log(`http://localhost:${port}`); }
