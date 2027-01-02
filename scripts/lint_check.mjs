import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const errors = [];
let filesChecked = 0;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(jsx?|mjs|cjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

// 1. Verify syntax of all pure Node/JS server & script files using `node --check`
const nodeTargets = [
  ...walk(path.join(root, 'server')),
  ...walk(path.join(root, 'scripts'))
].filter((f) => /\.(js|mjs|cjs)$/.test(f));

for (const file of nodeTargets) {
  filesChecked++;
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${path.relative(root, file)}: ${err.stderr?.toString().trim() || err.message}`);
  }
}

// 2. Scan src/ for unsafe dynamic execution, alert/open, and broken JSON imports
const srcFiles = walk(path.join(root, 'src'));
for (const file of srcFiles) {
  filesChecked++;
  const rel = path.relative(root, file);
  const content = fs.readFileSync(file, 'utf8');

  if (/\beval\s*\(/.test(content)) {
    errors.push(`${rel}: forbidden eval() detected`);
  }
  if (/\bnew\s+Function\s*\(/.test(content)) {
    errors.push(`${rel}: forbidden new Function() detected`);
  }
  if (/\bwindow\.alert\s*\(/.test(content)) {
    errors.push(`${rel}: avoid window.alert() in iframe runtime`);
  }
  if (/\bwindow\.open\s*\(/.test(content)) {
    // Allow only when explicitly guarded or skip; flag bare calls outside safe helpers
    const lines = content.split('\n');
    lines.forEach((ln, idx) => {
      if (/\bwindow\.open\s*\(/.test(ln) && !ln.includes('noopener')) {
        errors.push(`${rel}:${idx + 1}: window.open() without noopener`);
      }
    });
  }
}

// 3. Validate JSON config/data files
const jsonTargets = [
  'package.json',
  'firebase-blueprint.json',
  'public/data/bundle.json'
];
for (const rel of jsonTargets) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  filesChecked++;
  try {
    JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${rel}: ${err.message}`);
  }
}

if (errors.length > 0) {
  console.error(`Lint failed with ${errors.length} issue(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Lint passed: ${filesChecked} files checked, 0 issues.`);
