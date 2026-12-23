import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import postcss from 'postcss';
import { fileURLToPath } from 'node:url';

// Lit 3.3.3 normally reuses one TreeWalker for every template. A synchronous
// nested custom-element update can move that shared walker while its caller is
// still processing a template. Use a separate walker for each traversal.
const reentrantLit = {
  name: 'reentrant-lit-treewalker',
  setup(buildContext) {
    buildContext.onLoad({ filter: /[\\/]lit-html[\\/]lit-html\.js$/ }, async ({ path: filename }) => {
      let code = await readFile(filename, 'utf8');
      const replacements = [
        ['class S{constructor({strings:t,_$litType$:i},e){let r;', 'class S{constructor({strings:t,_$litType$:i},e){const P=document.createTreeWalker(document,129);let r;'],
        ['u(t){const{el:{content:i},parts:s}=this._$AD,e=(t?.creationScope??l).importNode(i,!0);P.currentNode=e;', 'u(t){const P=document.createTreeWalker(document,129);const{el:{content:i},parts:s}=this._$AD,e=(t?.creationScope??l).importNode(i,!0);P.currentNode=e;'],
      ];
      for (const [before, after] of replacements) {
        if (code.split(before).length !== 2) throw new Error('Unsupported lit-html version; review the TreeWalker compatibility patch.');
        code = code.replace(before, after);
      }
      return { contents: code, loader: 'js', resolveDir: path.dirname(filename) };
    });
  },
};

// For distribution as readable library source use Lit's named development
// modules. Apply the same per-traversal fix as in the standalone build.
const readableMaterial = {
  name: 'readable-material',
  setup(context) {
    context.onLoad({ filter: /[\\/]lit-html[\\/]development[\\/]lit-html\.js$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8');
      const walker = source.match(/^const walker = d\.createTreeWalker\(.*$/m)?.[0];
      if (!walker || source.match(/walker\.currentNode = (?:this\.el\.content|fragment);/g)?.length !== 2) {
        throw new Error('Review the Lit development TreeWalker patch.');
      }
      return { contents: source.replace(walker, '').replace(/walker\.currentNode = (?:this\.el\.content|fragment);/g, walker + '\n        $&') };
    });
    // Material Web publishes its static CSS templates on a single line.
    context.onLoad({ filter: /\.cssresult\.js$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8');
      const contents = source.replace(/css `([^`]*)`/g, (_, css) => {
        const sheet = postcss.parse(css);
        sheet.walk(node => {
          const indent = '  '.repeat(node.root() === node.parent ? 1 : node.parent.parent === node.root() ? 2 : 3);
          node.raws.before = '\n' + indent;
          if (node.nodes) {
            node.raws.after = '\n' + indent;
            node.raws.between = ' ';
          }
          if (node.type === 'decl') node.raws.between = ': ';
        });
        return 'css `' + sheet.toString() + '`';
      });
      return { contents };
    });
  },
};

// Keep registration lazy and idempotent when the userscript is injected twice.
export async function materialSource({ minify, part = 'all' }) {
  // GF already registers these dependencies via @require. Their imports in
  // the new components are side-effect only and must not register twice.
  const shared = {
    name: 'shared-elements',
    setup(context) {
      context.onLoad({ filter: /[\\/]@material[\\/]web[\\/](?:divider[\\/]divider|focus[\\/]md-focus-ring|ripple[\\/]ripple|elevation[\\/]elevation)\.js$/ },
        () => ({ contents: '' }));
    }
  };
  const entry = 'scripts/material-entry.js', extra = 'scripts/material-extra.js';
  const result = await build({
    ...(part === 'all' ? { stdin: { contents: "import './" + entry + "'; import './" + extra + "';", resolveDir: process.cwd() } }
      : { entryPoints: [part === 'extra' ? extra : entry] }),
    bundle: true, write: false,
    format: 'iife', platform: 'browser', target: ['chrome110', 'firefox115'],
    legalComments: 'inline', charset: 'utf8', minify,
    conditions: minify ? [] : ['development'],
    plugins: [...(part === 'extra' ? [shared] : []), minify ? reentrantLit : readableMaterial],
  });
  const names = ['md-checkbox', 'md-filled-button', 'md-filled-tonal-button',
    'md-text-button', 'md-icon-button', 'md-outlined-text-field', 'md-tabs',
    'md-primary-tab', 'md-secondary-tab', 'md-chip-set', 'md-filter-chip',
    'md-switch', 'md-outlined-select', 'md-select-option', 'md-linear-progress', 'md-fab',
    'md-list', 'md-list-item', 'md-menu', 'md-menu-item', 'md-sub-menu',
    'md-outlined-segmented-button', 'md-outlined-segmented-button-set'];
  if (part === 'extra') names.length = 0;
  if (part !== 'base') names.push('md-outlined-button', 'md-elevated-button', 'md-dialog');
  const bootstrap = part === 'extra' ? '  HLTVMD3Material.installBundledMaterialComponents();\n' : '';
  const source = `// Generated from scripts/material-entry.js; do not edit.\nexport function installBundledMaterialComponents() {\n${bootstrap}  const names = ${JSON.stringify(names)};\n  if (names.every(name => customElements.get(name))) return;\n  if (names.some(name => customElements.get(name))) throw new Error('A partial Material Web installation is already registered.');\n${result.outputFiles[0].text}\n}\n`;
  return source;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await writeFile('src/vendor/material-web.js', await materialSource({ minify: true }), 'utf8');
}
