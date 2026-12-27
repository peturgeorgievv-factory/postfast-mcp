// Music on Instagram Reels: the list_instagram_audio tool and the four
// create_posts controls that use its tracks, on both bindings, against the
// built dist. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { McpServer } from '@modelcontextprotocol/server';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/client';
import { buildTools, instructionsFor, registerCatalogTools } from '../dist/core/index.js';

const ACCOUNT = '11111111-1111-4111-8111-111111111111';
const WS = '33333333-3333-4333-8333-333333333333';
const SECRET = 'instagram-music-test-secret-32-chars';
const CONTROLS = ['instagramAudioId', 'instagramAudioLabel', 'instagramAudioVolume', 'instagramVideoVolume'];

/** A port that records every call; `without` names the methods it lacks. */
function recordingPort({ without = [] } = {}) {
  const calls = [];
  const port = new Proxy(
    {},
    {
      get: (_t, method) =>
        method === 'then' || without.includes(method)
          ? undefined
          : async (...args) => {
              calls.push({ method, args });
              return [{ audioId: '587784541076604', audioType: 'MUSIC' }];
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
const parse = (t, args) => t.inputSchema.safeParse(args);

/** tools/list as a client receives it, through the SDK. */
async function listed(binding) {
  const server = new McpServer({ name: 'instagram-music', version: '0.0.0' }, { capabilities: { tools: {} } });
  registerCatalogTools(server, { ...OPTIONS[binding], port: recordingPort().port });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: 'instagram-music', version: '0.0.0' });
  await client.connect(clientTransport);
  const { tools } = await client.listTools();
  await Promise.all([client.close(), server.close()]);
  return tools;
}

for (const binding of ['stdio', 'remote']) {
  const ws = binding === 'remote' ? WS : undefined;
  const withWs = (args) => (ws ? { ...args, workspaceId: ws } : args);

  test(`${binding}: list_instagram_audio hands its port method exactly the given arguments`, async () => {
    const { port, calls } = recordingPort();
    const list = tool(buildTools({ ...OPTIONS[binding], port }), 'list_instagram_audio');
    for (const args of [
      { socialMediaId: ACCOUNT },
      { socialMediaId: ACCOUNT, query: 'birthday', audioType: 'ORIGINAL_SOUND' },
      { socialMediaId: ACCOUNT, query: 'a'.repeat(100), audioType: 'MUSIC' },
    ]) {
      calls.length = 0;
      const { workspaceId, ...rest } = parse(list, withWs(args)).data;
      await list.run(port, rest, workspaceId);
      assert.deepEqual(calls, [{ method: 'listInstagramAudio', args: [args, ws] }]);
    }
    for (const bad of [
      {},
      { socialMediaId: 'not-an-account' },
      { socialMediaId: ACCOUNT, query: 'a'.repeat(101) },
      { socialMediaId: ACCOUNT, audioType: 'music' },
    ]) {
      assert.equal(parse(list, withWs(bad)).success, false, JSON.stringify(bad));
    }
  });

  test(`${binding}: list_instagram_audio only reads, and comes after the webhook tools`, async () => {
    const tools = await listed(binding);
    const names = tools.map((t) => t.name);
    assert.equal(names[names.indexOf('list_instagram_audio') - 1], 'list_webhook_deliveries');
    assert.deepEqual(tool(tools, 'list_instagram_audio').annotations, {
      title: 'List Instagram Audio',
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: true,
    });
  });

  test(`${binding}: create_posts keeps the four music controls and sends them on`, async () => {
    const { port, calls } = recordingPort();
    const create = tool(buildTools({ ...OPTIONS[binding], port }), 'create_posts');
    const controls = {
      instagramPublishType: 'REEL',
      instagramAudioId: '587784541076604',
      instagramAudioLabel: 'Birthday Wish · Shuba',
      instagramAudioVolume: 80,
      instagramVideoVolume: 1,
    };
    const post = { content: 'Launch day', socialMediaId: ACCOUNT, mediaItems: [{ key: 'video/a.mp4', type: 'VIDEO', sortOrder: 0 }] };
    const args = { posts: [post], status: 'DRAFT', controls };

    // Clients that stringify complex params get the same result.
    for (const sent of [controls, JSON.stringify(controls)]) {
      assert.deepEqual(parse(create, { ...args, controls: sent }).data.controls, controls);
    }
    const { workspaceId, ...rest } = parse(create, withWs(args)).data;
    await create.run(port, rest, workspaceId);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, 'createPosts');
    assert.deepEqual(calls[0].args[0].controls, controls);
    assert.equal(calls[0].args[1], ws);

    // The API's own bounds, so what it would refuse is never sent: an id of 1 to 32
    // digits, a 256-character label, whole volumes from 1 to 100.
    const accepts = (extra) => parse(create, { ...args, controls: extra }).success;
    for (const good of [
      { instagramAudioId: '1'.repeat(32) },
      { instagramAudioLabel: 'a'.repeat(256) },
      { instagramAudioVolume: 1, instagramVideoVolume: 100 },
    ]) {
      assert.equal(accepts(good), true, JSON.stringify(good));
    }
    for (const bad of [
      { instagramAudioId: 587784541076604 },
      { instagramAudioId: '' },
      { instagramAudioId: 'Birthday Wish' },
      { instagramAudioId: '123/comments' },
      { instagramAudioId: '1'.repeat(33) },
      { instagramAudioLabel: 'a'.repeat(257) },
      { instagramAudioVolume: 0 },
      { instagramAudioVolume: 101 },
      { instagramVideoVolume: 0 },
      { instagramVideoVolume: 10.5 },
      { instagramVideoVolume: '50' },
    ]) {
      assert.equal(accepts(bad), false, JSON.stringify(bad));
    }
  });

  test(`${binding}: the descriptions say which posts take music, and what refuses the call`, async () => {
    const tools = await listed(binding);
    const list = tool(tools, 'list_instagram_audio').description;
    const props = tool(tools, 'create_posts').inputSchema.properties.controls.properties;
    const keys = Object.keys(props);
    // In the Instagram block, after the AI label.
    assert.deepEqual(keys.slice(keys.indexOf('instagramIsAiGenerated') + 1, keys.indexOf('youtubePrivacy')), CONTROLS);

    for (const pattern of [
      /Pass an audioId to create_posts as controls\.instagramAudioId/,
      /a single video with instagramPublishType REEL or TIMELINE/,
      /search with the account you will post to/,
      /If this tool or create_posts answers instagramMusic\.requiresReconnect, the account needs a one-time reconnect: in PostFast, or through a connect link for INSTAGRAM \(generate_connect_link\), signing in with the same account\./,
      /It keeps its id, so the same socialMediaId works afterwards\.$/,
    ]) {
      assert.match(list, pattern);
    }
    for (const pattern of [
      /an audioId from list_instagram_audio/,
      /Only a single video with instagramPublishType REEL or TIMELINE can carry it/,
      /if any of them is a Story, a carousel or an image, the whole call is refused with HTTP 400 "instagramMusic\.reelsOnly"/,
      /each track its own create_posts call/,
      /can't be changed after publishing/,
      /the post fails instead of publishing without music/,
    ]) {
      assert.match(props.instagramAudioId.description, pattern);
    }
    assert.equal(props.instagramAudioId.pattern, '^\\d{1,32}$');
    for (const name of ['instagramAudioVolume', 'instagramVideoVolume']) {
      assert.deepEqual([props[name].type, props[name].minimum, props[name].maximum], ['integer', 1, 100], name);
      assert.match(props[name].description, /Omit for 100.*Used only with instagramAudioId\.$/, name);
    }

    // What a customer reads: Instagram and a one-time reconnect, never how an account is connected.
    for (const text of [list, ...CONTROLS.map((name) => props[name].description)]) {
      assert.doesNotMatch(text, /\bMeta\b|Facebook|\blogin\b|\bplans?\b|[—–]/i, text);
    }
  });

  test(`${binding}: the server instructions lead from the tool to the control`, () => {
    const line = instructionsFor(binding).split('\n').find((l) => l.startsWith('- Instagram: controls.'));
    assert.match(line, /Music on a Reel: list_instagram_audio, then controls\.instagramAudioId\.$/);
  });
}

test('a port without listInstagramAudio leaves out only that tool', () => {
  const logged = [];
  const original = console.error;
  console.error = (...args) => logged.push(args.join(' '));
  let partial;
  try {
    partial = buildTools({ ...OPTIONS.remote, port: recordingPort({ without: ['listInstagramAudio'] }).port });
  } finally {
    console.error = original;
  }
  const full = buildTools({ ...OPTIONS.remote, port: recordingPort().port });
  assert.deepEqual(
    partial.map((t) => t.name),
    full.map((t) => t.name).filter((name) => name !== 'list_instagram_audio'),
  );
  assert.equal(logged.length, 1);
  assert.match(logged[0], /skipping tool "list_instagram_audio".*listInstagramAudio\(\)/);
});
