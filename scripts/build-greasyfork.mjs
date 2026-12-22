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
        return { contents: `const styles = JSON.parse(GM_getResourceText("hltvStyles"));
          if (!styles || typeof styles !== "object" || Array.isArray(styles)) throw new Error("Invalid HLTV stylesheet resource");
          export default function readStyle(key) {
            if (typeof styles[key] !== "string") throw new Error("Missing HLTV stylesheet: " + key);
            return styles[key];
          }` };
      }
      const names = path.startsWith('@material/') ? colorExports : 'installBundledMaterialComponents';
      return { contents: 'export const { ' + names + ' } = HLTVMD3Material;' };
    });
    build.onLoad({ filter: /\.css$/ }, async ({ path: file }) => {
      const key = path.relative(root, file).split(path.sep).join('/');
      // Bundle new layouts as text until the next shared stylesheet release.
      if (key === 'src/layout/login.css' ||
          key === 'src/layout/login-challenge.css' ||
          key === 'src/layout/motion.css' ||
          key === 'src/styles/localization.css' ||
          key === 'src/layout/account.css' ||
          key === 'src/components/hltv/top20/styles/predictions.css' ||
          key === 'src/components/hltv/match-detail/styles/comparison-picker.css' ||
          key === 'src/components/hltv/match-detail/styles/map-comparison.css' ||
          key === 'src/components/hltv/match-detail/styles/match-layout.css' ||
          key === 'src/components/hltv/match-detail/styles/match-sections.css' ||
          key === 'src/components/hltv/matches/styles/schedule.css' ||
          key === 'src/components/hltv/match-detail/styles/live-panel-layout.css' ||
          key === 'src/components/hltv/news/styles/match-result.css' ||
          key === 'src/components/hltv/news/styles/article-modules.css') return;
      const css = await readFile(file, 'utf8');
      // Keep the published JSON compatible with existing installations, but
      // never depend on it for the first paint or the error panel.
      if (key !== 'src/styles/prepaint.css') sheets.set(key, css);
      if (key === 'src/styles/render-gate.css' || key === 'src/styles/prepaint.css') {
        return { contents: css, loader: 'text' };
      }
      return { contents: 'import readStyle from "hltv-styles"; export default readStyle(' + JSON.stringify(key) + ');' };
    });
  },
};
const { code } = await bundle({ plugins: [resources], buildCommand: 'build:greasyfork', routeFrames: true });
const assets = {
  // Greasy Fork serves library files with LF line endings.
  'material.js': library.outputFiles[0].text.replaceAll('\r\n', '\n'),
  'styles.json': JSON.stringify(Object.fromEntries([...sheets.keys()].sort().map(key => [key, sheets.get(key)])), null, 2) + '\n',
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
const script = code.replace('// ==/UserScript==', [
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
if (!sheets.size || !script.includes('GM_getResourceText("hltvStyles")') || !script.includes('HLTVMD3Material')) {
  throw new Error('Missing Greasy Fork dependencies.');
}
if (Buffer.byteLength(script) > 2 ** 21 || script.split('\n').some(line => line.length > 5000 && line.includes('function'))) {
  throw new Error('Review the Greasy Fork build for oversized or minified code.');
}
const filename = 'HLTV-Material-3-GreasyFork-' + pkg.version + '.user.js';
await writeFile(path.join(directory, filename), script);
// Greasy Fork matches this exact asset name in the GitHub release event.
await writeFile(path.join(directory, 'HLTV-Material-3-GreasyFork.user.js'), script);
console.log(filename, Buffer.byteLength(script), 'bytes');
