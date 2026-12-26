import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'acorn';
import postcss from 'postcss';
import * as esbuild from 'esbuild';
import { applicationOptions, bundle, licenseFooter, pkg, root } from './build.mjs';
import { upgradePinnedStyle } from './greasyfork-styles.mjs';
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
for (const key of Object.keys(sheets)) sheets[key] = upgradePinnedStyle(sheets[key]);
// Reuse unchanged runs of CSS from the hash-pinned resource. All overrides
// remain plain CSS strings. Check exact reconstruction before emitting code.
function stylesheetParts(base, css) {
  // Most rules are one line each. Resume matching after a declaration as
  // well as after a newline so editing one property doesn't inline the rule.
  const boundary = /[;{}\n]/g;
  const minRun = 80;
  const parts = [];
  let literalStart = 0;
  let start = 0;
  while (start + minRun <= css.length) {
    const pos = base.indexOf(css.slice(start, start + minRun));
    if (pos < 0) {
      boundary.lastIndex = start;
      if (!boundary.test(css)) break;
      start = boundary.lastIndex;
      continue;
    }
    if (start > literalStart) parts.push(css.slice(literalStart, start));
    let length = minRun;
    while (start + length < css.length && css[start + length] === base[pos + length]) length++;
    parts.push([pos, pos + length]);
    start += length;
    literalStart = start;
  }
  if (literalStart < css.length) parts.push(css.slice(literalStart));
  return parts;
}

// Compare the parsed rules, including nesting, before accepting a formatting change.
function sameCSS(a, b) {
  if (a.type !== b.type) return false;
  if (a.type === 'decl') return a.prop === b.prop && a.value === b.value && a.important === b.important;
  if (a.type === 'comment') return a.text === b.text;
  if (a.selector !== b.selector || a.name !== b.name || a.params !== b.params) return false;
  if (!a.nodes || !b.nodes) return a.nodes === b.nodes;
  return a.nodes.length === b.nodes.length && a.nodes.every((child, i) => sameCSS(child, b.nodes[i]));
}

// Only compact standalone CSS literals. Keep a line per rule and leave selectors,
// values, custom properties and comments intact. Resource offsets refer to the
// original text, so compacting a sliced fragment would be unsafe.
function inlineCSS(key, css) {
  const sheet = postcss.parse(css, { from: key });
  sheet.walk(node => {
    const raw = node.raws;
    if (!raw.before?.trim()) raw.before = node.type === 'decl' ? '' : '\n';
    if (node.nodes && !raw.after?.trim()) raw.after = '';
    if (node.type === 'decl') {
      if (!node.prop.startsWith('--') && /^\s*:\s*$/.test(raw.between)) raw.between = ':';
    } else if (node.nodes && !raw.between?.trim()) {
      raw.between = '';
    }
  });
  const contents = sheet.toString().trim();
  const compact = postcss.parse(contents, { from: key });
  if (!sameCSS(sheet, compact)) throw new Error('CSS changed during formatting: ' + key);
  return { contents, loader: 'text' };
}

function sharedCSS(key, css) {
  const base = sheets[key];
  if (!base || css.length < 500) return null;
  const parts = stylesheetParts(base, css);
  if (parts.map(p => typeof p === 'string' ? p : base.slice(...p)).join('') !== css) throw new Error(key);
  if (parts.length === 1 && Array.isArray(parts[0])) {
    const [start, end] = parts[0];
    const slice = end === base.length ? String(start) : start + ', ' + end;
    return { contents: 'import readStyle from "hltv-styles"; export default readStyle(' + JSON.stringify(key) + ').slice(' + slice + ');' };
  }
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
        return { resolveDir: root, contents: `import { upgradePinnedStyle } from "./scripts/greasyfork-styles.mjs";
          const styles = JSON.parse(GM_getResourceText("hltvStyles"));
          if (!styles || typeof styles !== "object" || Array.isArray(styles)) throw new Error("Invalid HLTV stylesheet resource");
          export default function readStyle(key) {
            if (typeof styles[key] !== "string") throw new Error("Missing HLTV stylesheet: " + key);
            return upgradePinnedStyle(styles[key]);
          }` };
      }
      if (path.startsWith('@material/')) return { contents: 'export const { ' + colorExports + ' } = HLTVMD3Material;' };
      return { contents: extras };
    });
    build.onLoad({ filter: /\.css$/ }, async ({ path: file }) => {
      const key = path.relative(root, file).split(path.sep).join('/');
      const css = (await readFile(file, 'utf8')).replaceAll('\r\n', '\n');
      // The cover must work before the deferred app reads its CSS resource.
      if (key === 'src/styles/render-gate.css' || key === 'src/styles/prepaint.css') {
        return { contents: css, loader: 'text' };
      }
      if (sheets[key] !== css) return sharedCSS(key, css) || inlineCSS(key, css);
      sharedCount++;
      return { contents: 'import readStyle from "hltv-styles"; export default readStyle(' + JSON.stringify(key) + ');' };
    });
  },
};
// Group the prepaint entry, the deferred app and their shared imports before
// emitting the single userscript. This keeps the import() boundary without
// generating an initialization function for every source file.
async function groupApplication() {
  const result = await esbuild.build({
    ...applicationOptions({ plugins: [resources], routeFrames: true }),
    format: 'esm', splitting: true, outdir: directory, metafile: true,
    logLevel: 'warning',
  });
  if (result.warnings.length) throw new Error('Resolve Greasy Fork bundle warnings before release.');
  const moduleId = file => path.relative(directory, file).split(path.sep).join('/');
  const files = new Map(result.outputFiles.map(file => [moduleId(file.path), file.text]));
  const entry = Object.entries(result.metafile.outputs).find(([, info]) => info.entryPoint === 'src/entry.js');
  if (!entry || !entry[1].inputs['src/extension/prepaint.js'] ||
      !entry[1].imports.some(item => item.kind === 'dynamic-import' &&
        result.metafile.outputs[item.path]?.entryPoint === 'src/main.js')) {
    throw new Error('Missing prepaint or deferred application');
  }
  const entryId = moduleId(path.resolve(root, entry[0]));
  // Resolve only the in-memory outputs. No chunk URLs or requests at runtime.
  return {
    name: 'grouped-userscript',
    setup(build) {
      build.onResolve({ filter: /.*/ }, args => {
        const file = args.kind === 'entry-point' ? entryId
          : path.posix.join(path.posix.dirname(args.importer), args.path);
        if (!files.has(file)) throw new Error('Unexpected userscript dependency: ' + args.path);
        return { path: file, namespace: 'grouped' };
      });
      build.onLoad({ filter: /.*/, namespace: 'grouped' }, args => ({ contents: files.get(args.path) }));
    },
  };
}
const { code } = await bundle({ plugins: [await groupApplication()], buildCommand: 'build:greasyfork', routeFrames: true });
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
const localPath = directory + path.sep;
if (!code.includes('hltv-md3-render-gate-style') || code.includes(localPath) || code.includes(JSON.stringify(localPath).slice(1, -1))) {
  throw new Error('Missing prepaint or unexpected build path in userscript.');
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
  // esbuild hoists the group's bindings into one declaration. Wrap long
  // lists of plain identifiers, leaving initializers and literals untouched.
  if (line.length > 160 && /^  var [\w$]+(?:, [\w$]+)+;$/.test(line)) {
    return line.slice(2).replace(/(?:[\w$]+, ){8}/g, group => group.trimEnd() + '\n\t');
  }
  return line.replace(/^  /, '')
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

parse(script, { ecmaVersion: 'latest', onToken(token) {
  if (token.type.keyword === 'import') throw new Error('Unexpected runtime module import');
} });
if (/^\/\/ @noframes/m.test(script) || !script.includes('window.frameElement?.dataset.hltvMd3RouteFrame') ||
    !script.includes('renderRuntimeRoute(')) throw new Error('Missing guarded SPA navigation');
if (!sharedCount || !script.includes('GM_getResourceText("hltvStyles")') || !script.includes('HLTVMD3Material')) {
  throw new Error('Missing Greasy Fork dependencies.');
}
const size = Buffer.byteLength(script);
const limit = 2 ** 21;
if (size > limit || script.split('\n').some(line => line.length > 5000 && line.includes('function'))) {
  throw new Error('Review the Greasy Fork build for oversized or minified code: ' + size);
}
const filename = 'HLTV-Material-3-GreasyFork-' + pkg.version + '.user.js';
await writeFile(path.join(directory, filename), script);
// Greasy Fork matches this exact asset name in the GitHub release event.
await writeFile(path.join(directory, 'HLTV-Material-3-GreasyFork.user.js'), script);
console.log(filename, size, 'bytes,', limit - size, 'bytes remaining');
