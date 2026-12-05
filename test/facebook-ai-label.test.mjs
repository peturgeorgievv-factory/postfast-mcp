// Facebook's AI label: the facebookIsAiGenerated control of create_posts, what
// its description promises, and the other AI flags naming it, on both
// bindings, against the built dist. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { buildTools, registerCatalogTools } from '../dist/core/index.js';

const ACCOUNT = '11111111-1111-4111-8111-111111111111';
const WS = '33333333-3333-4333-8333-333333333333';
const SECRET = 'facebook-ai-label-test-secret-32ch';

/** A port that records every call and answers with `answer`. */
function recordingPort(answer = { ok: true }) {
  const calls = [];
  const port = new Proxy(
    {},
    {
      get: (_t, method) =>
        method === 'then'
          ? undefined
          : async (...args) => {
              calls.push({ method, args });
              return answer;
            },
    },
  );
  return { port, calls };
}

const OPTIONS = {
  stdio: { binding: 'stdio' },
  remote: { binding: 'remote', withWorkspaceField: true, confirmGate: { secret: SECRET } },
};
const tool = (tools, name) => tools.find((t) => t.name === name);
const parse = (t, args) => z.object(t.inputSchema).safeParse(args);

/** tools/list as a client receives it, through the SDK. */
async function listed(binding) {
  const server = new McpServer({ name: 'facebook-ai-label', version: '0.0.0' }, { capabilities: { tools: {} } });
  registerCatalogTools(server, { ...OPTIONS[binding], port: recordingPort().port });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: 'facebook-ai-label', version: '0.0.0' });
  await client.connect(clientTransport);
  const { tools } = await client.listTools();
  await Promise.all([client.close(), server.close()]);
  return tools;
}

// The other platforms' AI flags: Facebook's names each of them, and each names Facebook's.
const OTHER_AI_FLAGS = ['tiktokIsAigc', 'instagramIsAiGenerated', 'youtubeContainsSyntheticMedia'];

for (const binding of ['stdio', 'remote']) {
  const ws = binding === 'remote' ? WS : undefined;

  test(`${binding}: create_posts keeps facebookIsAiGenerated and sends it on`, async () => {
    const { port, calls } = recordingPort();
    const create = tool(buildTools({ ...OPTIONS[binding], port }), 'create_posts');
    const controls = { facebookContentType: 'REEL', facebookIsAiGenerated: true };
    const post = { content: 'Made with AI', socialMediaId: ACCOUNT, mediaItems: [{ key: 'video/a.mp4', type: 'VIDEO', sortOrder: 0 }] };
    const args = { posts: [post], status: 'DRAFT', controls };

    assert.deepEqual(parse(create, args).data.controls, controls);
    // Clients that stringify complex params get the same result.
    assert.deepEqual(parse(create, { ...args, controls: JSON.stringify(controls) }).data.controls, controls);
    // A boolean, not a string.
    assert.equal(parse(create, { ...args, controls: { facebookIsAiGenerated: 'true' } }).success, false);

    const { workspaceId, ...rest } = parse(create, { ...args, ...(ws ? { workspaceId: ws } : {}) }).data;
    await create.run(port, rest, workspaceId);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, 'createPosts');
    assert.deepEqual(calls[0].args[0].controls, controls);
    assert.equal(calls[0].args[1], ws);
  });

  test(`${binding}: facebookIsAiGenerated says which Facebook posts take the label, and the other AI flags name it`, async () => {
    const tools = await listed(binding);
    const props = tool(tools, 'create_posts').inputSchema.properties.controls.properties;
    const keys = Object.keys(props);
    // In the Facebook block, after the place label.
    assert.deepEqual(keys.slice(keys.indexOf('facebookPlaceName'), keys.indexOf('facebookPlaceName') + 3), [
      'facebookPlaceName',
      'facebookIsAiGenerated',
      'gbpLocationId',
    ]);

    const flag = props.facebookIsAiGenerated;
    assert.equal(flag.type, 'boolean');
    for (const pattern of [
      /Adds Facebook's 'AI content' label/,
      /Facebook Reels and video Stories only \(facebookContentType REEL, or STORY with a video\)/,
      /On any other Facebook post it is rejected with HTTP 400 "facebookIsAiGenerated\.contentType\.notSupported", which fails the whole create_posts call/,
      /put Facebook feed posts and photo Stories in a separate call/,
      /Set at creation only: the label cannot be added or removed after publishing/,
    ]) {
      assert.match(flag.description, pattern);
    }
    for (const name of OTHER_AI_FLAGS) assert.ok(flag.description.includes(name), name);
    // The API refuses the flag on any other Facebook post, so nothing may call it ignored there.
    assert.doesNotMatch(flag.description, /\bignor/i);

    for (const name of OTHER_AI_FLAGS) {
      assert.match(props[name].description, /, Facebook's is facebookIsAiGenerated \(Reels and video Stories only\)\.$/, name);
    }
  });
}
