// The .mcpb bundle ships the stdio server with its production dependencies,
// minus what .mcpbignore names. A bare folder pattern such as "src/" matches at
// any depth, so it would also drop that folder inside a dependency, and the
// bundled server would fail to start: @opentelemetry/api, which the SDK loads,
// keeps its runtime code in build/src. Patterns for this repository's own
// folders are anchored ("/src/"). Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const patterns = readFileSync(join(ROOT, '.mcpbignore'), 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'));

/** Every folder name inside a package, without descending into its own node_modules. */
function folderNames(dir, names = new Set()) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === 'node_modules') continue;
    names.add(entry.name);
    folderNames(join(dir, entry.name), names);
  }
  return names;
}

test('no bare folder pattern in .mcpbignore drops a folder a production dependency ships', () => {
  // A trailing slash and no other slash: such a pattern matches at any depth.
  const bare = patterns
    .filter((pattern) => /^[^/!][^/]*\/$/.test(pattern) && !pattern.startsWith('.'))
    .map((pattern) => pattern.slice(0, -1));
  const packages = execFileSync('npm', ['ls', '--omit=dev', '--all', '--parseable'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter((path) => path.includes(`${join('node_modules', '')}`));
  assert.ok(packages.some((path) => path.endsWith(join('@opentelemetry', 'api'))), 'the SDK loads @opentelemetry/api');
  for (const path of packages) {
    const names = folderNames(path);
    for (const pattern of bare) {
      assert.ok(!names.has(pattern), `"${pattern}/" in .mcpbignore drops a folder of ${path}`);
    }
  }
  // This repository's own folders stay out of the bundle, anchored.
  for (const folder of ['/src/', '/scripts/', '/test/']) {
    assert.ok(patterns.includes(folder), `.mcpbignore lacks ${folder}`);
  }
  // Negative control: the old bare "src/" would have dropped the SDK's tracing code.
  assert.ok(folderNames(join(ROOT, 'node_modules/@opentelemetry/api')).has('src'));
});
