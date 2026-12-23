import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/**
 * Emits /manifest.json and /sw.js into the build, filling the service worker's
 * precache list with the real (hashed) output files. The cache version is a
 * hash of every shipped byte, so any change produces a fresh cache.
 */
function pwa(): Plugin {
  return {
    name: 'polybell-pwa',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const manifest = readFileSync('manifest.json', 'utf8');
      const hash = createHash('sha256').update(manifest);
      const files = ['./', 'manifest.json'];
      for (const [name, out] of Object.entries(bundle)) {
        hash.update(name).update(out.type === 'chunk' ? out.code : out.source);
        files.push(name);
      }
      for (const icon of readdirSync('public/icons')) {
        hash.update(readFileSync(`public/icons/${icon}`));
        files.push(`icons/${icon}`);
      }
      const sw = readFileSync('sw.js', 'utf8')
        .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace("['__PRECACHE__']", JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'manifest.json', source: manifest });
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
    },
  };
}

// The version players see comes from package.json: 1.2.0 shows as 1.2, 1.2.1 as 1.2.1.
const version = (JSON.parse(readFileSync('package.json', 'utf8')).version as string).replace(/\.0$/, '');

// A relative base lets the build run from any folder or sub-path.
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: { target: 'es2020', assetsInlineLimit: 0 },
  plugins: [pwa()],
});
