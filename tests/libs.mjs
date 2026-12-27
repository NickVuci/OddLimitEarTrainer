// Gives Node the two libraries the page imports from their published addresses.
// XENCORE and XENSOUND can name local builds; otherwise the published files are fetched once into tests/.cache.
import { registerHooks } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

export const LIBS = {
  xencore: ['XENCORE', 'https://nickvuci.github.io/XenCore/lib/xen-tune-core.browser.js'],
  xensound: ['XENSOUND', 'https://nickvuci.github.io/XenSound/lib/xensound.browser.js'],
};
export const libPath = {};
for (const [name, [env, url]] of Object.entries(LIBS)) {
  if (process.env[env]) { libPath[name] = process.env[env]; continue; }
  const dir = fileURLToPath(new URL('.cache/', import.meta.url)), file = `${dir}${name}.js`;
  if (!existsSync(file)) { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); mkdirSync(dir, { recursive: true }); writeFileSync(file, Buffer.from(await r.arrayBuffer())); }
  libPath[name] = file;
}
registerHooks({ resolve: (s, c, next) => libPath[s] ? { url: pathToFileURL(libPath[s]).href, shortCircuit: true } : next(s, c) });
