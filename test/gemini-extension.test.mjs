// The Gemini CLI extension manifest (gemini-extension.json), checked against
// the package it launches, the Claude Code plugin it mirrors, and what Gemini
// CLI's installer and loader expect. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const manifest = JSON.parse(read('gemini-extension.json'));
const pkg = JSON.parse(read('package.json'));
const claude = JSON.parse(read('.claude-plugin/plugin.json'));

test('the extension launches this release of the server, like the Claude Code plugin', () => {
  // Gemini CLI accepts only letters, digits and dashes, and installs the
  // extension in a folder of that name.
  assert.equal(manifest.name, 'postfast');
  assert.match(manifest.name, /^[a-zA-Z0-9-]+$/);
  assert.equal(manifest.version, pkg.version);
  assert.ok(manifest.description.length > 0);
  assert.deepEqual(manifest.mcpServers.postfast.args, ['-y', `postfast-mcp@${pkg.version}`]);
  assert.deepEqual(manifest.mcpServers, claude.mcpServers);
  // An installed extension is a copy of this repository, package.json
  // included and dist/ not built. Started there, npx runs that copy and fails,
  // so the server must start in the user's folder, the default.
  assert.equal(manifest.mcpServers.postfast.cwd, undefined);
});

test('the API key is a sensitive setting, and the server reads it from there', () => {
  // Gemini CLI passes the server only the variables that a setting declares,
  // so every ${VAR} in the server config needs one.
  const used = [...JSON.stringify(manifest.mcpServers).matchAll(/\$\{([A-Za-z_]\w*)\}/g)].map(([, name]) => name);
  assert.deepEqual(used, ['POSTFAST_API_KEY']);
  assert.deepEqual(
    manifest.settings.map(({ envVar, sensitive }) => ({ envVar, sensitive })),
    [{ envVar: 'POSTFAST_API_KEY', sensitive: true }],
  );
  for (const setting of manifest.settings) {
    assert.ok(setting.name.length > 0 && setting.description.length > 0, setting.envVar);
  }
});

test('Gemini CLI finds every skill in skills/', () => {
  // It loads skills/<dir>/SKILL.md and needs a name and a description.
  const dirs = readdirSync(join(ROOT, 'skills'));
  assert.ok(dirs.length > 0);
  for (const dir of dirs) {
    const front = /^---\n([\s\S]*?)\n---\n/.exec(read(join('skills', dir, 'SKILL.md')))?.[1] ?? '';
    assert.match(front, new RegExp(`^name: ${dir}$`, 'm'), dir);
    assert.match(front, /^description: \S/m, dir);
  }
});

test('a GitHub release installs as the extension, and the manifest stays out of the npm package and the .mcpb', () => {
  // `gemini extensions install <repo URL>` takes the latest release. A lone
  // asset would be installed as the extension, and Gemini CLI cannot unpack
  // the .mcpb. With a second asset it installs the release's source archive.
  const upload = /gh release upload "\$GITHUB_REF_NAME" (.+) --clobber/.exec(read('.github/workflows/release.yml'))?.[1] ?? '';
  assert.deepEqual(upload.split(' '), ['postfast-mcp.mcpb', 'postfast-mcp.mcpb.sha256']);

  assert.ok(!pkg.files.includes('gemini-extension.json'));
  assert.match(read('.mcpbignore'), /^\/gemini-extension\.json$/m);
});
