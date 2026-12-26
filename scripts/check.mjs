import fs from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { parse } from 'acorn';
import { analyze } from 'eslint-scope';
import postcss from 'postcss';
import { outputs, root, pkg, vmFile } from './build.mjs';
import { PAGE_ROUTES, PAGE_ROOT_IDS } from '../src/core/routes.js';
import { CONTENT_ASIDE_LAYOUTS, GRID_ASIDE_LAYOUTS } from '../src/layout/contracts.js';

const globals = new Set(`AbortController Array Boolean CSS CSSStyleSheet CustomEvent DOMException DOMParser DOMPoint Date Document Element Error TypeError Event EventTarget FormData GM_addStyle GM_getValue GM_registerMenuCommand GM_setValue HTMLAnchorElement HTMLElement HTMLFormElement HTMLImageElement InputEvent IntersectionObserver Intl JSON Map Math MouseEvent MutationObserver NaN Node NodeFilter Number Object PointerEvent Promise Proxy Reflect RegExp ResizeObserver Set String Symbol URL URLSearchParams WeakMap WeakSet cancelAnimationFrame clearTimeout customElements decodeURIComponent encodeURIComponent document fetch getComputedStyle globalThis history isNaN localStorage location matchMedia performance queueMicrotask requestAnimationFrame setTimeout undefined window console`.split(' '));
async function walk(directory) {
  const files = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(target));
    else files.push(target);
  }
  return files;
}
const failures = [];
const report = { version: pkg.version, modules: [], routes: PAGE_ROUTES.length, layouts: CONTENT_ASIDE_LAYOUTS.length + GRID_ASIDE_LAYOUTS.length };
const sourceFiles = await walk(path.join(root, 'src'));
const { files, metafile } = await outputs();
const catalog = JSON.parse(await fs.readFile(path.join(root, 'src/components/catalog.json'), 'utf8'));
const componentReport = { version: pkg.version, catalog: catalog.components, modules: [], failures: [] };
const primitiveFolders = new Set(['foundation','actions','selection','inputs','navigation','containment','collections','communication']);
function walkAst(node, visitor) {
  if (!node || typeof node !== 'object') return;
  visitor(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc' || key === 'range') continue;
    if (Array.isArray(value)) value.forEach((child) => walkAst(child, visitor));
    else if (value && typeof value === 'object') walkAst(value, visitor);
  }
}
for (const file of sourceFiles.filter((file) => file.endsWith('.js'))) {
  const relative = path.relative(root, file).replaceAll('\\', '/');
  const source = await fs.readFile(file, 'utf8');
  const ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module', ranges: true, locations: true });
  if (relative.startsWith('src/components/')) componentReport.modules.push(relative);
  for (const declaration of ast.body.filter((node) => node.type === 'ImportDeclaration')) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(relative), declaration.source.value));
    if (relative.startsWith('src/components/') && target.startsWith('src/pages/')) failures.push(`Component imports page controller: ${relative} -> ${target}`);
    if (relative.startsWith('src/components/') && primitiveFolders.has(relative.split('/')[2]) && (target.startsWith('src/components/hltv/') || target.startsWith('src/data/'))) failures.push(`Primitive imports domain code: ${relative} -> ${target}`);
    if (relative.startsWith('src/data/') && target.startsWith('src/components/')) failures.push(`Data extraction imports presentation: ${relative} -> ${target}`);
  }
  if (!relative.startsWith('src/vendor/') && !relative.startsWith('src/extension/')) walkAst(ast, (node) => {
    if (node.type !== 'CallExpression') return;
    const tag = node.arguments[0]?.value;
    const isCreation = node.callee.type === 'Identifier' && ['createElement','md3Node'].includes(node.callee.name) || node.callee.type === 'MemberExpression' && node.callee.object.name === 'document' && node.callee.property.name === 'createElement';
    if (isCreation && typeof tag === 'string' && tag.startsWith('md-')) failures.push(`Material element bypasses component API: ${relative}:${node.loc.start.line} (${tag})`);
  });
  const scope = analyze(ast, { ecmaVersion: 2024, sourceType: 'module' });
  for (const reference of scope.globalScope.through) {
    const name = reference.identifier.name;
    if (globals.has(name)) continue;
    if (relative === 'src/vendor/material-web.js' && name === 'litPropertyMetadata') continue;
    if (relative === 'src/core/config.js' && ['__HLTV_VERSION__', '__HLTV_VM_SPA__'].includes(name)) continue;
    failures.push(`${relative}:${reference.identifier.loc.start.line}: unresolved ${name}`);
  }
  const linked = relative in metafile.inputs;
  if (!linked) failures.push(`Unreachable module: ${relative}`);
  report.modules.push({ file: relative, bytes: Buffer.byteLength(source), imports: ast.body.filter((node) => node.type === 'ImportDeclaration').map((node) => node.source.value) });
}
for (const [name, contents] of files) {
  if (await fs.readFile(path.join(root, name), 'utf8') !== contents) failures.push(`Stale generated artifact: ${name}. Run npm run build.`);
}
const tokenFile = 'src/components/foundation/tokens.css';
const shapeTokens = new Set();
const tokens = postcss.parse(await fs.readFile(path.join(root, tokenFile), 'utf8'));
const shapeName = /^--(?:md-sys-shape-corner-[\w-]+|md3-[\w-]+-corner)$/;
tokens.walkDecls(shapeName, decl => shapeTokens.add(decl.prop));
for (const file of sourceFiles.filter((file) => file.endsWith('.css'))) {
  const relative = path.relative(root, file).replaceAll('\\', '/');
  if (!(relative in metafile.inputs)) failures.push(`Unused stylesheet: ${relative}`);
  const sheet = postcss.parse(await fs.readFile(file, 'utf8'), { from: relative });
  if (relative !== tokenFile) sheet.walkDecls(shapeName, decl => {
    failures.push('Define shape tokens in ' + tokenFile + ' only: ' + relative + ':' + decl.source.start.line);
  });
  // Watch logical corners, asymmetric radii and Material Web overrides too.
  sheet.walkDecls(/^(?:border(?:-[\w-]+)?-radius|--md[\w-]+(?:-shape|-radius))$/i, decl => {
    const value = decl.value.trim().replace(/var\((--[\w-]+)(,\s*999px)?\)/g, (raw, name, fallback) => {
      // The loading cover is inserted before the main theme is available.
      if (fallback && (relative !== 'src/styles/render-gate.css' || name !== '--md-sys-shape-corner-full')) return raw;
      return shapeTokens.has(name) ? 'token' : raw;
    });
    if (!/^(?:token|0|50%|inherit)(?:\s+(?:token|0|50%|inherit))*$/.test(value)) {
      failures.push('Use M3 shape tokens at ' + relative + ':' + decl.source.start.line + ': ' + decl.toString());
    }
  });
}
for (const entry of catalog.components) {
  const file = path.join(root, 'src/components', entry.module);
  const ast = parse(await fs.readFile(file, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  const names = new Set(ast.body.filter((node) => node.type === 'ExportNamedDeclaration').flatMap((node) => [node.declaration?.id?.name, ...(node.specifiers || []).map((specifier) => specifier.exported.name)]));
  for (const name of entry.exports) if (!names.has(name)) failures.push(`Catalog export missing: ${entry.name}.${name}`);
}
const rootIds = new Set(PAGE_ROOT_IDS);
for (const layout of [...CONTENT_ASIDE_LAYOUTS, ...GRID_ASIDE_LAYOUTS]) if (!rootIds.has(layout.rootId)) failures.push(`Unknown layout root: ${layout.rootId}`);
// Validate the dispatcher without evaluating any browser module in Node.
const router = parse(await fs.readFile(path.join(root, 'src/core/router.js'), 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
const builderFunction = router.body.map((node) => node.type === 'ExportNamedDeclaration' ? node.declaration : node).find((node) => node?.type === 'FunctionDeclaration' && node.id?.name === 'pageBuilders');
const builders = new Set(builderFunction.body.body.find((node) => node.type === 'ReturnStatement').argument.properties.map((node) => node.key.name));
for (const page of PAGE_ROUTES) if (!builders.has(page.builder)) failures.push(`Missing builder: ${page.builder}`);
if (!builders.has('generic')) failures.push('Missing generic fallback builder');
if (!files.get('HLTV-Material-3.user.js').includes('Apache License')) failures.push('Missing vendor license');
parse(files.get('HLTV-Material-3.user.js'), { ecmaVersion: 'latest', sourceType: 'script' });
const vm = files.get(vmFile);
const vmHeader = vm.split('// ==/UserScript==')[0];
if (!/^\/\/ @run-at\s+document-start$/m.test(vmHeader) || /^\/\/ @(require|resource|inject-into|noframes)\s/m.test(vmHeader) ||
    !vm.includes('window.frameElement?.dataset.hltvMd3RouteFrame') ||
    !vm.includes(files.get('prepaint-extension/prepaint.js')) || vm.indexOf('new DecompressionStream') < vm.indexOf('hltv-md3-render-gate-style')) {
  failures.push('Violentmonkey must apply the gate before loading the bundled theme in a single document-start script');
}
parse(vm, { ecmaVersion: 'latest', sourceType: 'script' });
const payload = vm.match(/const data = "([A-Za-z0-9+/=]+)";/);
if (!payload) throw new Error('Missing embedded Violentmonkey theme');
const vmSource = gunzipSync(Buffer.from(payload[1], 'base64')).toString('utf8');
const theme = parse(vmSource, { ecmaVersion: 'latest', sourceType: 'module' });
if (theme.body.length !== 1 || theme.body[0].type !== 'ExportDefaultDeclaration' ||
    theme.body[0].declaration.type !== 'FunctionDeclaration') failures.push('Invalid theme entry point');
walkAst(theme, node => {
  if (node.type === 'ImportDeclaration' || node.type === 'ImportExpression') failures.push('Unexpected theme dependency');
});
report.failures = failures;
componentReport.failures = failures;
await fs.mkdir(path.join(root, 'output/build'), { recursive: true });
await fs.writeFile(path.join(root, 'output/build/violentmonkey-theme.mjs'), vmSource);
await fs.writeFile(path.join(root, 'output/build/audit.json'), JSON.stringify(report, null, 2) + '\n');
await fs.writeFile(path.join(root, 'output/build/component-audit.json'), JSON.stringify(componentReport, null, 2) + '\n');
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else console.log(`Checked ${report.modules.length} modules, ${report.routes} routes, ${report.layouts} shared layouts and all generated artifacts.`);
