import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');

const errors = [];

function fail(msg) {
  errors.push(msg);
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

// 1. Verify built dist/ files exist and all asset paths in dist/index.html are strictly relative
const distIndexPath = path.join(DIST, 'index.html');
if (!fs.existsSync(distIndexPath)) {
  fail('Missing dist/index.html — run `npm run build` before `node scripts/verify-ci.mjs`.');
} else {
  const html = fs.readFileSync(distIndexPath, 'utf8');
  const assetRefs = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((m) => m[1]);
  if (assetRefs.length === 0) {
    fail('dist/index.html references no JS/CSS assets.');
  }
  for (const ref of assetRefs) {
    if (ref.startsWith('/') && !ref.startsWith('//')) {
      fail(`Absolute root path in dist/index.html will 404 on GitHub Pages subpath: ${ref}`);
      continue;
    }
    if (/^https?:\/\//i.test(ref)) continue;
    const cleanRef = ref.split('?')[0].replace(/^\.\//, '');
    const resolved = path.join(DIST, cleanRef);
    if (!fs.existsSync(resolved)) {
      fail(`Referenced build asset missing in dist/: ${ref}`);
    }
  }
}

const requiredDistFiles = [
  'dist/.nojekyll',
  'dist/assets/title_key_visual.webp',
  'dist/assets/portraits/kanne.png',
  'dist/assets/portraits/lawine.png',
  'dist/assets/portraits/richter.png',
  'dist/assets/portraits/frieren.png',
];
for (const rel of requiredDistFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing required static artifact: ${rel}`);
  } else if (!rel.endsWith('.nojekyll') && fs.statSync(full).size === 0) {
    fail(`Static artifact is empty: ${rel}`);
  }
}

// 1b. Verify bundled BGM tracks exist in dist/, stay within web loading budget, and have zero ID3 metadata/PII
const MAX_BGM_BYTES = 1_800_000; // 1.8 MB per track budget for fast web streaming
const audioBusSrc = readText('client/audio/AudioBus.ts');
const bundledMatch = audioBusSrc.match(/BUNDLED_BGM_TRACKS[\s\S]*?new Set\(\[([\s\S]*?)\]\)/);
if (bundledMatch) {
  const trackIds = [...bundledMatch[1].matchAll(/['"]([a-z0-9_]+)['"]/g)].map((m) => m[1]);
  for (const id of trackIds) {
    const distAudio = path.join(DIST, 'assets', 'audio', `bgm_${id}.mp3`);
    if (!fs.existsSync(distAudio)) {
      fail(`Bundled BGM track missing in dist/: dist/assets/audio/bgm_${id}.mp3`);
      continue;
    }
    const buf = fs.readFileSync(distAudio);
    if (buf.length === 0) {
      fail(`Bundled BGM track is empty: dist/assets/audio/bgm_${id}.mp3`);
    } else if (buf.length > MAX_BGM_BYTES) {
      fail(
        `Bundled BGM track exceeds ${(MAX_BGM_BYTES / 1024 / 1024).toFixed(1)} MB budget: bgm_${id}.mp3 (${(buf.length / 1024).toFixed(1)} KB)`,
      );
    }
    if (buf.subarray(0, 3).toString('ascii') === 'ID3') {
      fail(`Bundled BGM track contains ID3v2 header/metadata (strip for instant streaming & zero PII): bgm_${id}.mp3`);
    }
    if (buf.length >= 128 && buf.subarray(buf.length - 128, buf.length - 125).toString('ascii') === 'TAG') {
      fail(`Bundled BGM track contains trailing ID3v1 TAG metadata: bgm_${id}.mp3`);
    }
  }
}

// 2. Verify client source never hardcodes root-absolute `/assets/` paths
const clientFiles = walkFiles(path.join(ROOT, 'client'), ['.ts', '.css']);
for (const full of clientFiles) {
  const text = fs.readFileSync(full, 'utf8');
  const rel = path.relative(ROOT, full);
  if (/["'`]\/assets\//.test(text)) {
    fail(`Root-absolute /assets/ path found in ${rel} — use ./assets/ for GitHub Pages compatibility.`);
  }
}

// 3. Verify zero Japanese kana in source & docs (strict zh-TW / English bilingual)
const KANA_RE = /[\u3040-\u309F\u30A1-\u30FA\u30FC-\u30FF]/;
const checkDirs = ['shared', 'client', 'server'];
const textFiles = [
  ...checkDirs.flatMap((d) => walkFiles(path.join(ROOT, d), ['.ts', '.css'])),
  path.join(ROOT, 'index.html'),
  path.join(ROOT, 'README.md'),
];
for (const full of textFiles) {
  if (!fs.existsSync(full)) continue;
  const text = fs.readFileSync(full, 'utf8');
  const rel = path.relative(ROOT, full);
  if (KANA_RE.test(text)) {
    fail(`Japanese kana character found in ${rel}`);
  }
}

// 4. Privacy & secret leak scan across tracked source files
const SECRET_PATTERNS = [
  { name: 'Local Unix home path', re: /\/home\/[a-zA-Z0-9._-]+\// },
  { name: 'Local macOS Users path', re: /\/Users\/[a-zA-Z0-9._-]+\// },
  { name: 'Private key block', re: /BEGIN [A-Z ]*PRIVATE KEY/ },
  { name: 'Google API key', re: /AIza[0-9A-Za-z_-]{20,}/ },
  { name: 'GitHub PAT', re: /gh[pousr]_[0-9A-Za-z]{20,}/ },
  { name: 'OpenAI/Secret key', re: /\bsk-[0-9A-Za-z]{20,}\b/ },
];
const allSourceFiles = [
  ...textFiles,
  path.join(ROOT, 'Dockerfile'),
  path.join(ROOT, 'vite.config.ts'),
  path.join(ROOT, 'package.json'),
];
for (const full of allSourceFiles) {
  if (!fs.existsSync(full)) continue;
  const text = fs.readFileSync(full, 'utf8');
  const rel = path.relative(ROOT, full);
  for (const pat of SECRET_PATTERNS) {
    if (pat.re.test(text)) {
      fail(`Potential secret/PII leak (${pat.name}) detected in ${rel}`);
    }
  }
}

// 5. Verify CSS brace balance
const css = readText('client/styles.css');
let depth = 0;
for (const ch of css) {
  if (ch === '{') depth += 1;
  else if (ch === '}') depth -= 1;
  if (depth < 0) break;
}
if (depth !== 0) {
  fail(`Unbalanced CSS braces in client/styles.css (final depth=${depth}).`);
}

if (errors.length > 0) {
  console.error('[verify-ci] FAILED:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('[verify-ci] PASS: dist assets, relative paths, zero kana, zero PII/secrets, and CSS balance verified.');
