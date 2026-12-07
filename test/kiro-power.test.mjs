// The Agent Plugins power at the repository root (plugin.json, mcp.json and
// Kiro's dev.kiro/ folder), which Kiro installs from this repository's URL.
// Checked against Agent Plugins 1.0.0, the package it launches and what Kiro
// reads. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const plugin = JSON.parse(read('plugin.json'));
const mcp = JSON.parse(read('mcp.json'));
const pkg = JSON.parse(read('package.json'));
const alias = JSON.parse(read('packages/postfast/package.json'));
const SCHEMAS = 'https://agent-plugins.org/schemas/1.0.0';

test('plugin.json is an Agent Plugins 1.0.0 manifest for this release', () => {
  // The manifest schema is closed, and so is its author object.
  const fields = ['$schema', 'name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords'];
  assert.deepEqual(Object.keys(plugin), fields);
  assert.equal(plugin.$schema, `${SCHEMAS}/plugin.schema.json`);
  // Kiro identifies an installed power by its name, so it never changes.
  assert.equal(plugin.name, 'postfast');
  assert.match(plugin.name, /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/);
  assert.equal(plugin.version, pkg.version);
  assert.deepEqual(plugin.author, { name: 'PostFast', url: 'https://postfa.st' });
  assert.equal(plugin.homepage, 'https://postfa.st/api-integrations/mcp');
  assert.equal(plugin.repository, 'https://github.com/peturgeorgievv-factory/postfast-mcp');
  assert.equal(plugin.license, 'MIT');
  // Kiro activates the power when the user's words match a keyword.
  assert.ok(plugin.keywords.includes('postfast'));
  assert.ok(plugin.keywords.every((k) => typeof k === 'string' && k === k.toLowerCase() && k.trim() === k));
});

test('mcp.json starts this release of the server with the key from POSTFAST_API_KEY', () => {
  assert.deepEqual(Object.keys(mcp), ['$schema', 'mcpServers']);
  assert.equal(mcp.$schema, `${SCHEMAS}/mcp.schema.json`);
  // Agent Plugins starts a server in the plugin root when it names no cwd.
  // Installed from this repository, that is an unbuilt copy of it, where
  // `npx postfast-mcp@<version>` runs the copy and fails with "command not
  // found". The bare `postfast` package runs the same server from npm. Kiro
  // fills in ${POSTFAST_API_KEY} from the environment it was started in.
  assert.deepEqual(mcp.mcpServers, {
    postfast: {
      type: 'stdio',
      command: 'npx',
      args: ['-y', `postfast@${pkg.version}`],
      env: { POSTFAST_API_KEY: '${POSTFAST_API_KEY}' },
    },
  });
  assert.equal(alias.name, 'postfast');
  assert.equal(alias.version, pkg.version);
  assert.equal(alias.dependencies['postfast-mcp'], pkg.version);
});

test('the power loads every skill in skills/', () => {
  // Agent Skills: a name of lowercase letters, digits and hyphens that matches
  // its folder, and a description of at most 1024 characters.
  const dirs = readdirSync(join(ROOT, 'skills'));
  assert.ok(dirs.length > 0);
  for (const dir of dirs) {
    assert.match(dir, /^(?!.*--)[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/);
    const front = /^---\n([\s\S]*?)\n---\n/.exec(read(join('skills', dir, 'SKILL.md')))?.[1] ?? '';
    assert.match(front, new RegExp(`^name: ${dir}$`, 'm'), dir);
    const description = /^description: (.+)$/m.exec(front)?.[1] ?? '';
    assert.ok(description.length > 0 && description.length <= 1024, dir);
  }
});

test('Kiro shows INSTRUCTIONS.md when the power activates: how to get and pass the key', () => {
  assert.deepEqual(readdirSync(join(ROOT, 'dev.kiro')), ['INSTRUCTIONS.md']);
  const instructions = read('dev.kiro/INSTRUCTIONS.md');
  assert.match(instructions, /open API in the sidebar and click Generate API Key/);
  assert.match(instructions, /7-day free trial at https:\/\/app\.postfa\.st/);
  assert.match(instructions, /`POSTFAST_API_KEY`/);
  for (const [file, text] of [['plugin.json', plugin.description], ['dev.kiro/INSTRUCTIONS.md', instructions]]) {
    assert.doesNotMatch(text, /\u2014/, `${file} has an em dash`);
  }
});

test('the power stays out of the npm package and the .mcpb', () => {
  for (const path of ['plugin.json', 'mcp.json', 'dev.kiro']) {
    assert.ok(!pkg.files.includes(path), path);
    assert.match(read('.mcpbignore'), new RegExp(`^/${path.replace('.', '\\.')}/?$`, 'm'), path);
  }
});
