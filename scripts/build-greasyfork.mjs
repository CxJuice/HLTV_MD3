import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'acorn';
import * as esbuild from 'esbuild';
import { bundle, licenseFooter, pkg, root } from './build.mjs';
import { materialSource } from './generate-material-vendor.mjs';

const directory = path.join(root, 'output', 'release');
// Pin library revisions independently of the userscript version. On changes,
// upload the generated dependency as a new library version before updating its pin.
const published = {
  'material.js': {
    url: 'https://update.greasyfork.org/scripts/611847/2040175/HLTV%20Material%203%20Components.js',
    sha256: '9220507f8eb128c7fa182569ae1a3553b0c7dab2d603c9417d0752164efa71e7',
  },
  'styles.json': {
    url: 'https://update.greasyfork.org/scripts/611848/2040176/HLTV%20Material%203%20Styles.js',
    sha256: '4af91fcb97384cb4569478df110c2b37ad44a82d719a608d479ad8062bbd521f',
  },
};
const colorExports = 'Hct, SchemeTonalSpot, argbFromHex, hexFromArgb, xyzFromArgb';

// Only third-party components and color utilities go in @require. Keep the same
// lazy registration and Lit compatibility patch as the standalone extension.
const library = await esbuild.build({
  stdin: {
    resolveDir: root,
    sourcefile: 'material-library.js',
    contents: await materialSource({ minify: false, part: 'base' }) +
      'export { ' + colorExports + ' } from "@material/material-color-utilities";',
  },
  globalName: 'HLTVMD3Material',
  format: 'iife', platform: 'browser', target: ['chrome110', 'firefox115'],
  bundle: true, write: false, charset: 'utf8', minify: false, legalComments: 'inline',
  footer: { js: await licenseFooter() },
});

// Preserve per-page stylesheet loading and ordering. The single cached JSON
// resource contains plain CSS strings, never executable code.
// Only use the immutable @resource for byte-identical styles. Inline all
// changed or newly added CSS so existing installs can keep the same library.
async function loadPublishedStyles() {
  const { url, sha256 } = published['styles.json'];
  const cache = path.join(directory, 'styles.json');
  const digest = text => createHash('sha256').update(text).digest('hex');
  const cached = await readFile(cache, 'utf8').catch(() => null);
  if (cached && digest(cached) === sha256) return cached;
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('Cannot load pinned CSS: HTTP ' + response.status);
  const text = await response.text();
  if (digest(text) !== sha256) throw new Error('Pinned Greasy Fork CSS failed verification');
  return text;
}
const publishedStyles = await loadPublishedStyles();
const sheets = JSON.parse(publishedStyles);
// Reuse unchanged runs of CSS from the hash-pinned resource. All overrides
// remain plain CSS strings. Check exact reconstruction before emitting code.
function sharedCSS(key, css) {
  const base = sheets[key];
  if (!base || css.length < 500) return null;
  const parts = [];
  let start = 0;
  while (start < css.length) {
    const end = css.indexOf('\n', start) + 1 || css.length;
    const pos = base.indexOf(css.slice(start, end));
    if (pos >= 0 && end - start > 8) {
      let length = end - start;
      while (start + length < css.length && css[start + length] === base[pos + length]) length++;
      if (length > 80) {
        parts.push([pos, pos + length]);
        start += length;
        continue;
      }
    }
    if (typeof parts.at(-1) !== 'string') parts.push('');
    parts[parts.length - 1] += css.slice(start, end);
    start = end;
  }
  if (parts.map(p => typeof p === 'string' ? p : base.slice(...p)).join('') !== css) throw new Error(key);
  const expression = parts.map(p => typeof p === 'string' ? JSON.stringify(p) : 'base.slice(' + p.join(', ') + ')').join(' +\n');
  if (expression.length + 200 >= css.length) return null;
  return { contents: 'import readStyle from "hltv-styles"; const base = readStyle(' + JSON.stringify(key) + '); export default ' + expression + ';' };
}
const extras = await materialSource({ minify: false, part: 'extra' });
let sharedCount = 0;
const resources = {
  name: 'greasyfork-resources',
  setup(build) {
    build.onResolve({ filter: /^(?:@material\/material-color-utilities|.*\/vendor\/material-web\.js|hltv-styles)$/ },
      ({ path }) => ({ path, namespace: 'userscript' }));
    build.onLoad({ filter: /.*/, namespace: 'userscript' }, ({ path }) => {
      if (path === 'hltv-styles') {
        return { contents: `const styles = JSON.parse(GM_getResourceText("hltvStyles"));
          if (!styles || typeof styles !== "object" || Array.isArray(styles)) throw new Error("Invalid HLTV stylesheet resource");
          export default function readStyle(key) {
            if (typeof styles[key] !== "string") throw new Error("Missing HLTV stylesheet: " + key);
            return styles[key];
          }` };
      }
      if (path.startsWith('@material/')) return { contents: 'export const { ' + colorExports + ' } = HLTVMD3Material;' };
      return { contents: extras };
    });
    build.onLoad({ filter: /\.css$/ }, async ({ path: file }) => {
      const key = path.relative(root, file).split(path.sep).join('/');
      const css = (await readFile(file, 'utf8')).replaceAll('\r\n', '\n');
      if (key === 'src/styles/render-gate.css' || key === 'src/styles/prepaint.css' || sheets[key] !== css) {
        return sharedCSS(key, css) || { contents: css, loader: 'text' };
      }
      sharedCount++;
      return { contents: 'import readStyle from "hltv-styles"; export default readStyle(' + JSON.stringify(key) + ');' };
    });
  },
};
const { code } = await bundle({ plugins: [resources], buildCommand: 'build:greasyfork', routeFrames: true });
const assets = {
  // Greasy Fork serves library files with LF line endings.
  'material.js': library.outputFiles[0].text.replaceAll('\r\n', '\n'),
  'styles.json': publishedStyles,
};
await mkdir(directory, { recursive: true });
for (const [name, contents] of Object.entries(assets)) {
  await writeFile(path.join(directory, name), contents);
}
function pinned(name) {
  const { url, sha256 } = published[name];
  const digest = createHash('sha256').update(assets[name]).digest('hex');
  if (digest !== sha256) {
    throw new Error(name + ' differs from Greasy Fork. Publish the new library and update its pin: ' + digest);
  }
  return url + '#sha256=' + sha256;
}
if (!code.includes('// src/extension/prepaint.js') || code.includes('import("./main.js")')) {
  throw new Error('The userscript must include prepaint and an inlined application.');
}
// Use tab indentation in the readable release, never inside literal text.
const protectedLines = new Set();
parse(code, { ecmaVersion: 'latest', locations: true, onToken(token) {
  for (let n = token.loc.start.line + 1; n <= token.loc.end.line; n++) protectedLines.add(n);
} });
// Treat the generated IIFE body as the top level of the readable script.
// Keep relative indentation, metadata, license notices and multiline literals.
const lines = code.split('\n');
const wrapper = lines.indexOf('(() => {');
const endWrapper = lines.lastIndexOf('})();');
if (wrapper < 0 || endWrapper <= wrapper) throw new Error('Unexpected userscript wrapper');
const readable = lines.map((line, i) => {
  if (protectedLines.has(i + 1) || i <= wrapper || i >= endWrapper) return line;
  return line.replace(/^\s*\/\/ src\/[^\s]+\.js$/, '').replace(/^  /, '')
    .replace(/^(?:  )+/, spaces => '\t'.repeat(spaces.length / 2));
}).join('\n');
const script = readable.replace('// ==/UserScript==', [
  '// @require      ' + pinned('material.js'),
  '// @resource     hltvStyles ' + pinned('styles.json'),
  '// @grant        GM_getResourceText',
  '// ==/UserScript==',
  '// Material Web ' + pkg.devDependencies['@material/web'] + ' and Material Color Utilities ' +
    pkg.devDependencies['@material/material-color-utilities'] + ' are bundled in material.js.',
].join('\n'));

parse(script, { ecmaVersion: 'latest' });
if (/^\/\/ @noframes/m.test(script) || !script.includes('window.frameElement?.dataset.hltvMd3RouteFrame') ||
    !script.includes('renderRuntimeRoute(')) throw new Error('Missing guarded SPA navigation');
if (!sharedCount || !script.includes('GM_getResourceText("hltvStyles")') || !script.includes('HLTVMD3Material')) {
  throw new Error('Missing Greasy Fork dependencies.');
}
if (Buffer.byteLength(script) > 2 ** 21 || script.split('\n').some(line => line.length > 5000 && line.includes('function'))) {
  throw new Error('Review the Greasy Fork build for oversized or minified code: ' + Buffer.byteLength(script));
}
const filename = 'HLTV-Material-3-GreasyFork-' + pkg.version + '.user.js';
await writeFile(path.join(directory, filename), script);
// Greasy Fork matches this exact asset name in the GitHub release event.
await writeFile(path.join(directory, 'HLTV-Material-3-GreasyFork.user.js'), script);
console.log(filename, Buffer.byteLength(script), 'bytes');
