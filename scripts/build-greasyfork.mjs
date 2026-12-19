import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'acorn';
import * as esbuild from 'esbuild';
import { bundle, licenseFooter, pkg, root } from './build.mjs';
import { materialSource } from './generate-material-vendor.mjs';

const directory = path.join(root, 'output', 'release');
const base = 'https://github.com/CxJuice/HLTV_MD3/releases/download/v' + pkg.version + '/';
const colorExports = 'Hct, SchemeTonalSpot, argbFromHex, hexFromArgb, xyzFromArgb';

// Only third-party components and color utilities go in @require. Keep the same
// lazy registration and Lit compatibility patch as the standalone extension.
const library = await esbuild.build({
  stdin: {
    resolveDir: root,
    sourcefile: 'material-library.js',
    contents: await materialSource({ minify: false }) +
      'export { ' + colorExports + ' } from "@material/material-color-utilities";',
  },
  globalName: 'HLTVMD3Material',
  format: 'iife', platform: 'browser', target: ['chrome110', 'firefox115'],
  bundle: true, write: false, charset: 'utf8', minify: false, legalComments: 'inline',
  footer: { js: await licenseFooter() },
});

// Preserve per-page stylesheet loading and ordering. The single cached JSON
// resource contains plain CSS strings, never executable code.
const sheets = new Map();
const resources = {
  name: 'greasyfork-resources',
  setup(build) {
    build.onResolve({ filter: /^(?:@material\/material-color-utilities|.*\/vendor\/material-web\.js|hltv-styles)$/ },
      ({ path }) => ({ path, namespace: 'userscript' }));
    build.onLoad({ filter: /.*/, namespace: 'userscript' }, ({ path }) => {
      if (path === 'hltv-styles') {
        return { contents: 'export default JSON.parse(GM_getResourceText("hltvStyles"));' };
      }
      const names = path.startsWith('@material/') ? colorExports : 'installBundledMaterialComponents';
      return { contents: 'export const { ' + names + ' } = HLTVMD3Material;' };
    });
    build.onLoad({ filter: /\.css$/ }, async ({ path: file }) => {
      const key = path.relative(root, file).split(path.sep).join('/');
      sheets.set(key, await readFile(file, 'utf8'));
      return { contents: 'import styles from "hltv-styles"; export default styles[' + JSON.stringify(key) + '];' };
    });
  },
};
const { code } = await bundle({ plugins: [resources], buildCommand: 'build:greasyfork' });
const assets = {
  'material.js': library.outputFiles[0].text,
  'styles.json': JSON.stringify(Object.fromEntries([...sheets.keys()].sort().map(key => [key, sheets.get(key)])), null, 2) + '\n',
};
function pinned(name) {
  return base + name + '#sha256=' + createHash('sha256').update(assets[name]).digest('hex');
}
const script = code.replace('// ==/UserScript==', [
  '// @require      ' + pinned('material.js'),
  '// @resource     hltvStyles ' + pinned('styles.json'),
  '// @grant        GM_getResourceText',
  '// ==/UserScript==',
  '// Material Web ' + pkg.devDependencies['@material/web'] + ' and Material Color Utilities ' +
    pkg.devDependencies['@material/material-color-utilities'] + ' are bundled in material.js.',
].join('\n'));

parse(script, { ecmaVersion: 'latest' });
if (!sheets.size || !script.includes('GM_getResourceText("hltvStyles")') || !script.includes('HLTVMD3Material')) {
  throw new Error('Missing Greasy Fork dependencies.');
}
if (Buffer.byteLength(script) > 2 ** 21 || script.split('\n').some(line => line.length > 5000 && line.includes('function'))) {
  throw new Error('Review the Greasy Fork build for oversized or minified code.');
}
const filename = 'HLTV-Material-3-GreasyFork-' + pkg.version + '.user.js';
await mkdir(directory, { recursive: true });
for (const [name, contents] of Object.entries({ ...assets, [filename]: script })) {
  await writeFile(path.join(directory, name), contents);
  console.log(name, Buffer.byteLength(contents), 'bytes');
}
