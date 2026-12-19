import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));

const projectLicense = await fs.readFile(path.join(root, 'LICENSE'), 'utf8');

// A standalone userscript has no companion files, so keep the notices in the bundle.
export async function licenseFooter() {
  const notices = [
    ['HLTV Material 3 — ' + pkg.license, projectLicense],
    ['Material Web, Material Color Utilities and Material Symbols', await fs.readFile(path.join(root, 'node_modules/@material/web/LICENSE'), 'utf8')],
    ['Lit, lit-html, lit-element and @lit/reactive-element (modified template traversal)', await fs.readFile(path.join(root, 'node_modules/lit/LICENSE'), 'utf8')],
    ['tslib', await fs.readFile(path.join(root, 'node_modules/tslib/LICENSE.txt'), 'utf8')],
  ];
  return notices.map(([name, text]) => '/* ' + name + '\n' + text.trimEnd() + '\n*/').join('\n');
}

export async function bundle({ plugins = [], buildCommand = 'build' } = {}) {
  const metadata = (await fs.readFile(path.join(root, 'src/userscript.meta.txt'), 'utf8'))
    .replaceAll('__VERSION__', pkg.version).replaceAll('__LICENSE__', pkg.license).trim();
  const result = await esbuild.build({
    absWorkingDir: root,
    entryPoints: ['src/entry.js'],
    bundle: true,
    plugins,
    write: false,
    outfile: 'HLTV-Material-3.user.js',
    format: 'iife',
    platform: 'browser',
    target: ['chrome110', 'firefox115'],
    charset: 'utf8',
    legalComments: 'inline',
    treeShaking: true,
    minify: false,
    define: { __HLTV_VERSION__: JSON.stringify(pkg.version) },
    loader: { '.css': 'text' },
    banner: { js: metadata + '\n// Generated from src/entry.js. Edit src/, then run npm run ' + buildCommand + '.\n' },
    footer: { js: await licenseFooter() },
    metafile: true,
    logLevel: 'warning',
  });
  if (result.warnings.length) throw new Error('Bundle warnings must be resolved before release.');
  return { code: result.outputFiles[0].text, metafile: result.metafile };
}

export async function outputs() {
  const { code, metafile } = await bundle();
  const prepaintCss = (await Promise.all(['render-gate', 'prepaint'].map(name =>
    fs.readFile(path.join(root, 'src/styles', name + '.css'), 'utf8')))).join('\n');
  const prepaintJs = (await esbuild.build({
    absWorkingDir: root, entryPoints: ['src/extension/prepaint.js'], bundle: true,
    define: { __HLTV_VERSION__: JSON.stringify(pkg.version) },
    write: false, format: 'iife', target: ['chrome110', 'firefox115'],
    loader: { '.css': 'text' }, charset: 'utf8',
  })).outputFiles[0].text;
  const colorLicense = await fs.readFile(path.join(root, 'src/vendor/material-color-utilities-LICENSE.txt'), 'utf8');
  const manifest = {
    manifest_version: 3,
    name: 'HLTV Material 3',
    version: pkg.version,
    description: 'Native HLTV content is hidden before DOM display; only the rebuilt Material 3 interface is rendered.',
    content_scripts: [{
      matches: ['https://www.hltv.org/*', 'https://hltv.org/*'],
      css: ['prepaint.css'],
      js: ['prepaint.js', 'theme.js'],
      // Material Web registers custom elements in the document's registry.
      // Chrome exposes no customElements registry in isolated content scripts.
      world: 'MAIN',
      run_at: 'document_start',
      all_frames: false,
    }],
  };
  const companion = {
    ...manifest, name: 'HLTV Material 3 Prepaint',
    description: 'Early display protection for the HLTV Material 3 userscript. Install alongside the userscript only.',
    content_scripts: [{ ...manifest.content_scripts[0], js: ['prepaint.js'], world: 'ISOLATED' }],
  };
  return {
    files: new Map([
      ['HLTV-Material-3.user.js', code],
      ['material-extension/theme.js', code],
      ['material-extension/LICENSE', projectLicense],
      ['material-extension/manifest.json', JSON.stringify(manifest, null, 2) + '\n'],
      ['material-extension/README.md', `# HLTV Material 3 — complete extension

Version ${pkg.version}. Generated from the same modular source as the userscript.
The package includes the render gate, prepaint watchdog and complete theme;
it needs no userscript manager or external JavaScript download.

## Install

In a Chromium browser with local-extension support, choose **Load unpacked**
and select this directory. Reload HLTV tabs. Disable older copies of the theme
and the standalone Prepaint companion when using this complete package.

Only the rebuilt Material interface is painted. To view the original page,
choose the original-page action and confirm in the current tab. Direct original-view
links also require confirmation.

## Development and validation

Edit \`src/\` in the project, then run \`npm run build\` or double-click
\`build.py\`. Do not edit \`theme.js\` here: it is a generated artifact.
Package versions, the userscript and both render-gate copies are checked by
\`npm run check\`.

The generated script is tested in Edge using representative page fixtures,
including SPA navigation and recovery. Installation in the user's extension
manager and every current live route require separate verification.
`],
      ['material-extension/prepaint.css', prepaintCss],
      ['material-extension/material-color-utilities-LICENSE.txt', colorLicense],
      ['material-extension/prepaint.js', prepaintJs],
      ['prepaint-extension/prepaint.css', prepaintCss],
      ['prepaint-extension/prepaint.js', prepaintJs],
      ['prepaint-extension/manifest.json', JSON.stringify(companion, null, 2) + '\n'],
      ['prepaint-extension/LICENSE', projectLicense],
    ]),
    metafile,
  };
}

export async function build() {
  const { files, metafile } = await outputs();
  // Bundle completely before replacing installable artifacts.
  for (const [name, contents] of files) {
    const destination = path.join(root, name);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination + '.tmp', contents, 'utf8');
    await fs.rename(destination + '.tmp', destination);
  }
  await fs.mkdir(path.join(root, 'output/build'), { recursive: true });
  await fs.writeFile(path.join(root, 'output/build/metafile.json'), JSON.stringify(metafile, null, 2) + '\n');
  console.log(`Built HLTV Material 3 ${pkg.version}: ${Object.keys(metafile.inputs).length} source assets, ${Buffer.byteLength(files.get('HLTV-Material-3.user.js'))} bytes.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await build();
  if (process.argv.includes('--watch')) {
    let dirty = false;
    let building = false;
    let timer;
    const rebuild = async () => {
      if (building || !dirty) return;
      building = true;
      try {
        do {
          dirty = false;
          try { await build(); } catch (error) { console.error(error.message); }
        } while (dirty);
      } finally { building = false; }
    };
    (async () => {
      const events = fs.watch(path.join(root, 'src'), { recursive: true });
      for await (const event of events) {
        if (!event.filename) continue;
        dirty = true;
        clearTimeout(timer);
        timer = setTimeout(rebuild, 100);
      }
    })().catch(console.error);
    console.log('Watching src/; Ctrl+C to stop.');
  }
}
