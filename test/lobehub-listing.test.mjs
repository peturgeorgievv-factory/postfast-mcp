// lhm.plugin.json: the manifest LobeHub's Market CLI publishes as a new version
// of PostFast's listing (identifier peturgeorgievv-factory-postfast-mcp),
// signed in as the listing's owner:
//
//   npx -y @lobehub/market-cli@0.0.49 plugin update --dir .
//
// Its tools are this build's stdio tools/list, as `lhm plugin init` reads them,
// so a catalog change fails here until the file is updated on purpose:
//
//   UPDATE_SNAPSHOT=1 npm test    # then review the diff of lhm.plugin.json
//
// Its version moves with each release (scripts/stamp-versions.mjs). Run with
// `npm test` (needs the build).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/sdk/client/stdio.js';

const FILE = new URL('../lhm.plugin.json', import.meta.url);
const SERVER = fileURLToPath(new URL('../dist/stdio/index.js', import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const raw = readFileSync(FILE, 'utf8');
const manifest = JSON.parse(raw);

/** The stdio server's tools/list. Listing tools makes no API call, so any key will do. */
async function listStdioTools() {
  const client = new Client({ name: 'lobehub-listing-test', version: '0.0.0' });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [SERVER],
      env: { ...getDefaultEnvironment(), POSTFAST_API_KEY: 'not-a-real-key' },
    }),
  );
  try {
    const tools = [];
    let cursor;
    do {
      const page = await client.listTools(cursor ? { cursor } : undefined);
      tools.push(...page.tools);
      cursor = page.nextCursor;
    } while (cursor);
    return tools;
  } finally {
    await client.close();
  }
}

test('lhm.plugin.json names PostFast as the owner of the listing, for this release', () => {
  // Only fields LobeHub's publish API takes (@lobehub/market-sdk 0.49.0).
  const allowed = ['identifier', 'name', 'version', 'description', 'author', 'authorUrl', 'homepage', 'icon', 'category', 'tags', 'prompts', 'resources', 'tools'];
  assert.deepEqual(Object.keys(manifest).filter((key) => !allowed.includes(key)), []);
  assert.equal(manifest.identifier, 'peturgeorgievv-factory-postfast-mcp');
  assert.equal(manifest.name, 'PostFast');
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.author, 'PostFast');
  assert.equal(manifest.authorUrl, 'https://postfa.st');
  assert.equal(manifest.homepage, 'https://postfa.st/api-integrations/mcp');
  // LobeHub reads cloudEndpoint as a copy of the server that LobeHub itself
  // hosts, so the hosted server is named in the description instead.
  assert.equal(manifest.cloudEndpoint, undefined);
  assert.match(manifest.description, /open API in the sidebar, then click Generate API Key/);
  assert.match(manifest.description, /https:\/\/mcp\.postfa\.st\/mcp/);
  assert.match(manifest.description, /Authorization: Bearer <key>/);
  assert.doesNotMatch(manifest.description, /—/);
  // No key ever goes into the file: lhm plugin init needs none.
  assert.doesNotMatch(raw, /POSTFAST_API_KEY=|not-a-real-key|placeholder-not-a-key/);
});

test('its tools are what this build lists over stdio', async () => {
  const tools = await listStdioTools();
  if (process.env.UPDATE_SNAPSHOT) {
    writeFileSync(FILE, `${JSON.stringify({ ...manifest, tools }, null, 2)}\n`);
    console.log(`updated ${fileURLToPath(FILE)}`);
    return;
  }
  assert.deepEqual(manifest.prompts, []);
  assert.deepEqual(manifest.resources, []);
  assert.deepEqual(manifest.tools, tools);
});
