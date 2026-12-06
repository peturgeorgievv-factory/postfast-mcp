// The stdio server started without POSTFAST_API_KEY: one line on stderr that
// says how to get a key, nothing on stdout (the protocol channel), exit code 1,
// no stack trace. Run with `npm test` (needs the build).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MISSING_API_KEY_MESSAGE } from '../dist/stdio/rest-adapter.js';

const SERVER = fileURLToPath(new URL('../dist/stdio/index.js', import.meta.url));

/** Starts the server with the given POSTFAST_API_KEY (undefined: unset). */
function start(apiKey) {
  const env = { ...process.env };
  delete env.POSTFAST_API_KEY;
  if (apiKey !== undefined) env.POSTFAST_API_KEY = apiKey;
  return spawnSync(process.execPath, [SERVER], { env, encoding: 'utf8', timeout: 20_000 });
}

for (const [label, apiKey] of [
  ['unset', undefined],
  ['empty', ''],
  ['blank', '   '],
]) {
  test(`POSTFAST_API_KEY ${label}: one line on stderr, exit code 1`, () => {
    const run = start(apiKey);
    assert.equal(run.status, 1);
    assert.equal(run.stdout, '');
    assert.equal(run.stderr, `${MISSING_API_KEY_MESSAGE}\n`);
  });
}

test('the line says where the key is and where to start a trial', () => {
  assert.doesNotMatch(MISSING_API_KEY_MESSAGE, /\n/);
  assert.match(MISSING_API_KEY_MESSAGE, /^POSTFAST_API_KEY is not set\./);
  assert.match(MISSING_API_KEY_MESSAGE, /open API in the sidebar and click Generate API Key/);
  assert.match(MISSING_API_KEY_MESSAGE, /7-day free trial at https:\/\/app\.postfa\.st$/);
});
