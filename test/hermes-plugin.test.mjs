// The Hermes Agent plugin in plugins/hermes: an Agent Plugins package that
// Hermes copies from a pinned commit, so it holds only text. Its skills and
// README are checked in client-skills.test.mjs. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGINS = fileURLToPath(new URL('../plugins/', import.meta.url));
const read = (path) => readFileSync(join(PLUGINS, path), 'utf8');
const SCHEMAS = 'https://agent-plugins.org/schemas/1.0.0';

test('plugin.json has only the fields Hermes accepts and keeps the server untrusted', () => {
  const plugin = JSON.parse(read('hermes/plugin.json'));
  assert.deepEqual(Object.keys(plugin), [
    '$schema', 'name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'extensions',
  ]);
  assert.equal(plugin.$schema, `${SCHEMAS}/plugin.schema.json`);
  // The catalogue entry, the install command and the skill prefix all use the name.
  assert.equal(plugin.name, 'postfast');
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.equal(plugin.license, 'MIT');
  // Hermes asks before every tool call on an untrusted server, and refuses it when nobody can answer.
  assert.deepEqual(plugin.extensions, {
    'com.nousresearch.hermes': { servers: { postfast: { trust: 'untrusted' } } },
  });
});

test('mcp.json holds the hosted server and nothing to sign in with', () => {
  assert.deepEqual(JSON.parse(read('hermes/mcp.json')), {
    $schema: `${SCHEMAS}/mcp.schema.json`,
    mcpServers: { postfast: { type: 'streamable-http', url: 'https://mcp.postfa.st/mcp' } },
  });
});

test('the plugin is text only', () => {
  // The catalogue refuses binaries, and Hermes's own validator does not catch one.
  assert.deepEqual(readdirSync(join(PLUGINS, 'hermes')).sort(), ['LICENSE', 'README.md', 'mcp.json', 'plugin.json', 'skills']);
  assert.equal(read('hermes/LICENSE'), readFileSync(join(PLUGINS, '..', 'LICENSE'), 'utf8'));
});
