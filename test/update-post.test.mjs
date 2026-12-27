// The update_post tool on both bindings, against the built dist: what it
// hands the port (null keeps a value, so it goes through as sent), the checks
// on controls (the API drops a name it doesn't know), its place and hints,
// and the rules its description and the server instructions have to carry.
// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { McpServer } from '@modelcontextprotocol/server';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/client';
import { buildTools, instructionsFor, registerCatalogTools } from '../dist/core/index.js';

const POST = '11111111-1111-4111-8111-111111111111';
const WS = '33333333-3333-4333-8333-333333333333';
const SECRET = 'update-post-test-secret-32-chars';
/** One item of list_posts, as the API answers an edit. */
const EDITED = { id: POST, content: 'New text', status: 'SCHEDULED', approvalStatus: 'PENDING_APPROVAL' };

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
              return EDITED;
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

/** A client and server over the real SDK, with the binding's options. */
async function connect(binding, port) {
  const server = new McpServer({ name: 'update-post', version: '0.0.0' }, { capabilities: { tools: {} } });
  registerCatalogTools(server, { ...OPTIONS[binding], port });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: 'update-post', version: '0.0.0' });
  await client.connect(clientTransport);
  return { client, close: () => Promise.all([client.close(), server.close()]) };
}

for (const binding of ['stdio', 'remote']) {
  const ws = binding === 'remote' ? WS : undefined;
  const withWs = (args) => (ws ? { ...args, workspaceId: ws } : args);

  test(`${binding}: update_post hands updatePost exactly the given fields, nulls included`, async () => {
    const media = [{ key: 'image/new.jpg', type: 'IMAGE', sortOrder: 0 }];
    for (const args of [
      // Rescheduling is the same call with only a time.
      { id: POST, scheduledAt: '2027-01-20T09:00:00+02:00' },
      // A strict client sends null for every field it leaves alone; null keeps a value.
      { id: POST, content: 'New text', firstComment: null, mediaItems: null, scheduledAt: null, controls: null },
      // Empty values remove the text, the first comment and the media.
      { id: POST, content: '', firstComment: '', mediaItems: [] },
      // A setting set to null is cleared, so null stays inside controls.
      { id: POST, mediaItems: media, controls: { instagramLocationId: null, instagramLocationName: null, threadsTopicTag: 'news' } },
    ]) {
      const { port, calls } = recordingPort();
      const update = tool(buildTools({ ...OPTIONS[binding], port }), 'update_post');
      const parsed = parse(update, withWs(args));
      assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
      const { workspaceId, ...rest } = parsed.data;
      assert.deepEqual(await update.run(port, rest, workspaceId), EDITED);
      assert.deepEqual(calls, [{ method: 'updatePost', args: [args, ws] }]);
    }
  });

  test(`${binding}: update_post parses stringified media and controls, and checks every control`, () => {
    const update = tool(buildTools({ ...OPTIONS[binding], port: recordingPort().port }), 'update_post');
    const parsed = parse(update, {
      id: POST,
      mediaItems: '[{"key":"video/a.mp4","type":"VIDEO","sortOrder":0}]',
      controls: '{"youtubePrivacy":"UNLISTED"}',
    });
    assert.deepEqual(parsed.data, {
      id: POST,
      mediaItems: [{ key: 'video/a.mp4', type: 'VIDEO', sortOrder: 0 }],
      controls: { youtubePrivacy: 'UNLISTED' },
    });
    // Each refusal names the control, since the API would drop an unknown name and answer 200.
    const refusals = [
      [{ instagramPublishTyp: 'REEL' }, 'controls.instagramPublishTyp', /is not one of create_posts' controls/],
      [{ facebookAllowComments: false }, 'controls.facebookAllowComments', /is not one of create_posts' controls/],
      [{ instagramPublishType: 'reel' }, 'controls.instagramPublishType', /expected one of/],
      [{ threadsTopicTag: '' }, 'controls.threadsTopicTag', /expected string to have >=1 characters/],
      [{ instagramAudioVolume: 101 }, 'controls.instagramAudioVolume', /<=100/],
      [{ facebookTargetCountries: ['BGR'] }, 'controls.facebookTargetCountries.0', /exactly 2 characters/],
    ];
    for (const [controls, path, message] of refusals) {
      const result = parse(update, { id: POST, controls });
      assert.equal(result.success, false, JSON.stringify(controls));
      assert.deepEqual(result.error.issues.map((issue) => issue.path.join('.')), [path]);
      assert.match(result.error.issues[0].message, message);
    }
    for (const bad of [
      {},
      { id: 'not-a-post' },
      { id: POST, content: 42 },
      { id: POST, mediaItems: [{ key: 'image/a.jpg', type: 'GIF', sortOrder: 0 }] },
      { id: POST, controls: ['youtubePrivacy'] },
    ]) {
      assert.equal(parse(update, bad).success, false, JSON.stringify(bad));
    }
    // The account, status and approval aren't fields here, so they never reach the API.
    assert.deepEqual(parse(update, { id: POST, socialMediaId: POST, status: 'DRAFT', approvalStatus: 'APPROVED' }).data, {
      id: POST,
    });
  });

  test(`${binding}: update_post overwrites, repeats safely, comes last and needs posts:write`, async () => {
    const tools = buildTools({ ...OPTIONS[binding], port: recordingPort().port });
    const names = tools.map((t) => t.name);
    assert.equal(names.length, binding === 'stdio' ? 34 : 40);
    assert.deepEqual(names.slice(-2), ['list_instagram_audio', 'update_post']);
    const update = tool(tools, 'update_post');
    assert.equal(update.title, 'Update Post');
    assert.deepEqual(update.annotations, {
      title: 'Update Post',
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    });
    assert.deepEqual(update.securitySchemes, binding === 'remote' ? [{ type: 'oauth2', scopes: ['posts:write'] }] : undefined);

    // As a client lists it: controls is an open object, so the listed schema stays small.
    const { client, close } = await connect(binding, recordingPort().port);
    const listed = tool((await client.listTools()).tools, 'update_post');
    await close();
    assert.deepEqual(listed.inputSchema.required, ['id']);
    assert.deepEqual(listed.inputSchema.properties.controls.anyOf, [
      { type: 'object', properties: {}, additionalProperties: {} },
      { type: 'null' },
    ]);
    assert.ok(JSON.stringify(listed.inputSchema).length < 3000, `${JSON.stringify(listed.inputSchema).length} characters`);
  });

  test(`${binding}: a port without updatePost skips update_post and nothing else`, () => {
    const logged = [];
    const original = console.error;
    console.error = (...args) => logged.push(args.join(' '));
    let full;
    let older;
    try {
      full = buildTools({ ...OPTIONS[binding], port: recordingPort().port });
      older = buildTools({ ...OPTIONS[binding], port: recordingPort({ without: ['updatePost'] }).port });
    } finally {
      console.error = original;
    }
    const view = (tools) => tools.map((t) => [t.name, t.description, t.annotations, Object.keys(t.inputSchema.shape)]);
    assert.deepEqual(view(older), view(full.filter((t) => t.name !== 'update_post')));
    assert.deepEqual(logged, [
      '[postfast-mcp/core] skipping tool "update_post": the backend port does not implement updatePost() yet (older adapter, newer catalog)',
    ]);
  });

  test(`${binding}: a call through the SDK reaches the port and returns the edited post`, async () => {
    const { port, calls } = recordingPort();
    const { client, close } = await connect(binding, port);
    const result = await client.callTool({
      name: 'update_post',
      arguments: withWs({ id: POST, content: 'New text', scheduledAt: null, controls: { tiktokMusicSoundId: null } }),
    });
    await close();
    assert.equal(result.isError, undefined);
    assert.deepEqual(result.structuredContent, EDITED);
    assert.deepEqual(JSON.parse(result.content[0].text), EDITED);
    assert.deepEqual(calls, [
      { method: 'updatePost', args: [{ id: POST, content: 'New text', scheduledAt: null, controls: { tiktokMusicSoundId: null } }, ws] },
    ]);
  });

  test(`${binding}: the description gives the model the editing rules`, () => {
    const tools = buildTools({ ...OPTIONS[binding], port: recordingPort().port });
    const text = tool(tools, 'update_post').description;
    for (const rule of [
      /instead of deleting it and creating it again/,
      /Works on DRAFT, SCHEDULED and FAILED posts; a post that is publishing right now \(PROCESSING\) or PUBLISHED can't be changed \(HTTP 403\)/,
      /isn't in this workspace gives HTTP 404/,
      /a field left out or null keeps its value, an empty string removes the text or the first comment, and an empty mediaItems list removes the media/,
      /mediaItems replaces the whole list/,
      /controls changes only the settings it names, with the names and values of create_posts' controls; a setting set to null is cleared/,
      /To reschedule, send only scheduledAt/,
      /a FAILED post stays FAILED/,
      /The account, the status and the approval can't be changed here/,
      /the same HTTP 400 codes as create_posts/,
      /Returns the updated post, as list_posts gives it/,
      /show the user the post \(account, time, first line\) with its current values and the new ones/,
      /The approval doesn't change/,
      /an APPROVED post goes out with the edit at its time/i,
    ]) {
      assert.match(text, rule);
    }
    if (binding === 'remote') {
      assert.match(text, /for an APPROVED post call this only after they say yes in the conversation/);
      assert.match(text, /still goes out only through approve_posts/);
    } else {
      assert.doesNotMatch(text, /say yes|approve_posts/);
      assert.match(text, /stays held for review in PostFast/);
    }
  });

  test(`${binding}: the instructions and the other post tools send changes to update_post`, () => {
    const tools = buildTools({ ...OPTIONS[binding], port: recordingPort().port });
    const instructions = instructionsFor(binding);
    assert.match(instructions, /change a post with it instead of deleting it and creating it again/);
    assert.match(instructions, /reconnect it, then retry the post with update_post and a new scheduledAt/);
    assert.match(tool(tools, 'list_posts').description, /reconnect, then retry it with update_post and a new scheduledAt/);
    if (binding === 'remote') {
      assert.match(instructions, /for an APPROVED post show the user its current and new values and call update_post only after they say yes/);
      assert.match(
        tool(tools, 'approve_posts').description,
        /don't approve it as it is\. Tell the user, and only if they agree, give it a new time with update_post, then approve it\./,
      );
    } else {
      assert.doesNotMatch(instructions, /update_post only after/);
    }
    for (const t of tools) assert.doesNotMatch(t.description, /create it again with a new time and delete the old one/, t.name);
  });
}
