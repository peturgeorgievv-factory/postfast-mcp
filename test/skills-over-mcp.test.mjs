// The hosted surface on MCP SDK v2, served through createMcpHandler with the
// wiring the host uses: the catalog on every request, and the skills (the MCP
// Skills extension, io.modelcontextprotocol/skills) only on 2026-07-28
// requests, so clients on 2025-11-25 and 2025-06-18 keep the surface they
// have; skills reach clients only on that revision anyway. Also the scope
// challenge in both forms, the stdio server on both revisions, and that a
// CommonJS host passes its server to the catalog without a cast.
// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { McpServer, createMcpHandler } from '@modelcontextprotocol/server';
import { SkillsExtension, memorySkillFiles } from '@modelcontextprotocol/server/ext/skills';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/client/stdio';
import { SkillsClient } from '@modelcontextprotocol/client/ext/skills';
import {
  APP_RESOURCE_URI,
  InsufficientScopeError,
  REMOTE_SKILLS_CACHE_HINT,
  buildTools,
  instructionsFor,
  registerCatalogTools,
  remoteSkillFiles,
} from '../dist/core/index.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const STDIO = join(ROOT, 'dist/stdio/index.js');
const SKILLS_DIR = 'plugins/postfast/skills/';
const SNAPSHOT = JSON.parse(readFileSync(join(ROOT, 'test/snapshots/remote-surface.json'), 'utf8'));
const STDIO_TOOLS = JSON.parse(readFileSync(join(ROOT, 'lhm.plugin.json'), 'utf8')).tools.map((tool) => tool.name);
const SKILL_NAMES = ['get-started', 'manage-comments', 'performance-report', 'repurpose-content', 'schedule-posts'];
const SECRET = 'skills-over-mcp-test-secret-32-ch';
const PRM = 'https://mcp.example.com/.well-known/oauth-protected-resource/mcp';
const APP = {
  mediaOrigin: 'https://media.example.com',
  domain: 'https://view.example.com',
  webAppUrl: 'https://app.example.com',
};

const bytesOf = (text) => Buffer.from(text, 'utf8');
const sha256 = (text) => `sha256:${createHash('sha256').update(bytesOf(text)).digest('hex')}`;

/** A port where every method exists and every call is recorded; `refuse` names those the backend refuses for scope. */
function backend(refuse = []) {
  const calls = [];
  const port = new Proxy(
    {},
    {
      get: (_t, method) =>
        method === 'then'
          ? undefined
          : async () => {
              calls.push(method);
              if (refuse.includes(method)) throw new InsufficientScopeError('Insufficient scope.');
              return { ok: true };
            },
    },
  );
  return { port, calls };
}

/** The host's wiring on SDK v2: one skills catalog, attached to every 2026-07-28 server before it connects. */
async function hostHandler({ port = backend().port, app = false, stepUp = false } = {}) {
  const skills = await SkillsExtension.load(memorySkillFiles(remoteSkillFiles()), {
    strict: true,
    cacheHint: REMOTE_SKILLS_CACHE_HINT,
  });
  return createMcpHandler((ctx) => {
    const server = new McpServer(
      { name: 'skills-over-mcp', version: '0.0.0' },
      { capabilities: { tools: {}, logging: {} }, instructions: instructionsFor('remote') },
    );
    registerCatalogTools(server, {
      binding: 'remote',
      withWorkspaceField: true,
      port,
      confirmGate: { secret: SECRET },
      scopeChallenge: { resourceMetadataUrl: PRM, ...(stepUp ? { stepUp: true } : {}) },
      ...(app ? { app: APP } : {}),
    });
    if (ctx.era === 'modern') skills.attach(server);
    return server;
  });
}

/** An OAuth token's authInfo as the host's sign-in check builds it, with the metadata URL a step-up 403 names. */
const token = (scopes) => ({
  token: 'test-token',
  clientId: 'https://client.example.com/oauth/metadata.json',
  scopes,
  resourceMetadataUrl: PRM,
});

/** A v2 client on the handler, at 2026-07-28 (`modern`) or with the 2025 handshake, sending `authInfo` with every request. */
async function connect(handler, { modern, authInfo } = {}) {
  const client = new Client(
    { name: 'skills-over-mcp', version: '0.0.0' },
    modern ? { versionNegotiation: { mode: 'auto' } } : {},
  );
  const transport = new StreamableHTTPClientTransport(new URL('http://localhost/mcp'), {
    fetch: (input, init) => handler.fetch(new Request(input, init), authInfo ? { authInfo } : undefined),
  });
  await client.connect(transport);
  return client;
}

const META = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientInfo': { name: 'skills-over-mcp', version: '0.0.0' },
  'io.modelcontextprotocol/clientCapabilities': {},
};

/**
 * One raw POST, so results keep fields the SDK client's types drop (a tool's
 * top-level securitySchemes) and the HTTP status and challenge show. `era` is
 * a 2025 revision, or `modern` for 2026-07-28 with its per-request `_meta`
 * and headers.
 */
async function post(handler, era, method, params = {}, authInfo) {
  const modern = era === 'modern';
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  if (modern) {
    Object.assign(headers, { 'mcp-protocol-version': '2026-07-28', 'mcp-method': method });
    if (method === 'tools/call') headers['mcp-name'] = params.name;
  } else if (method !== 'initialize') {
    headers['mcp-protocol-version'] = era;
  }
  const body = { jsonrpc: '2.0', id: 1, method, params: modern ? { ...params, _meta: META } : params };
  const res = await handler.fetch(
    new Request('http://localhost/mcp', { method: 'POST', headers, body: JSON.stringify(body) }),
    authInfo ? { authInfo } : undefined,
  );
  const text = await res.text();
  const json = text.trimStart().startsWith('{')
    ? text
    : text
        .split('\n')
        .filter((line) => line.startsWith('data: '))
        .map((line) => line.slice(6))
        .join('');
  return { status: res.status, challenge: res.headers.get('www-authenticate'), message: json ? JSON.parse(json) : undefined };
}

/** The JSON-RPC message of one raw request. */
const rpc = async (...args) => (await post(...args)).message;

/** The parameters of a Bearer challenge. */
function parseChallenge(challenge) {
  assert.match(challenge ?? '', /^Bearer /);
  return Object.fromEntries([...challenge.matchAll(/([a-z_]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
}

const trackedSkillFiles = () =>
  execFileSync('git', ['ls-files', '-z', SKILLS_DIR], { cwd: ROOT, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
    .map((path) => path.slice(SKILLS_DIR.length))
    .sort();

test('the hosted skills are the directory plugin\'s files, built into dist, and the package ships only that copy', () => {
  const tracked = trackedSkillFiles();
  const files = remoteSkillFiles();
  assert.deepEqual(Object.keys(files).sort(), tracked);
  for (const path of tracked) {
    assert.equal(files[path], readFileSync(join(ROOT, SKILLS_DIR, path), 'utf8'), path);
  }
  assert.ok(Object.isFrozen(files));
  assert.equal(remoteSkillFiles(), files, 'read once');

  const out = JSON.parse(
    execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' }),
  );
  // npm 12 keys the result by package name; earlier versions return an array.
  const [packed] = Array.isArray(out) ? out : Object.values(out);
  const paths = packed.files.map((file) => file.path);
  assert.deepEqual(
    paths.filter((path) => path.startsWith('dist/remote-skills/')).sort(),
    tracked.map((path) => `dist/remote-skills/${path}`),
  );
  assert.ok(!paths.some((path) => path.startsWith('plugins/')), 'nothing else from the plugin');
  // The stdio bundle serves no skills.
  assert.match(readFileSync(join(ROOT, '.mcpbignore'), 'utf8'), /^dist\/remote-skills\/$/m);
});

test('each hosted skill keeps within the limits hosts set for skills served over MCP', () => {
  const files = remoteSkillFiles();
  const bySkill = Map.groupBy(Object.keys(files), (path) => path.split('/')[0]);
  assert.deepEqual([...bySkill.keys()].sort(), SKILL_NAMES);
  assert.ok(bySkill.size <= 100, 'at most 100 skills per server');
  for (const [name, paths] of bySkill) {
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(name.length <= 64 && name !== 'anthropic-skills', name);
    const text = files[`${name}/SKILL.md`];
    assert.ok(text, `${name}: no SKILL.md`);
    const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1];
    assert.ok(front, `${name}: SKILL.md must begin with frontmatter`);
    const meta = yaml.load(front);
    assert.equal(meta.name, name);
    assert.equal(typeof meta.description, 'string');
    assert.ok(Buffer.byteLength(JSON.stringify(meta)) <= 32 * 1024, `${name}: frontmatter over 32 KiB`);
    assert.ok(bytesOf(text).length <= 1_000_000, `${name}: SKILL.md over 1 MB`);
    assert.ok(paths.length <= 512, `${name}: over 512 files`);
    const total = paths.reduce((sum, path) => sum + bytesOf(files[path]).length, 0);
    assert.ok(total <= 16 * 1024 * 1024, `${name}: over 16 MiB`);
    for (const path of paths) {
      // Plain Markdown, in paths of letters, digits, dots, hyphens and underscores.
      assert.match(path, /\.md$/, path);
      const segments = path.split('/');
      assert.ok(segments.every((segment) => /^[A-Za-z0-9._-]+$/.test(segment)), path);
      assert.ok(segments.length <= 10 && bytesOf(path).length <= 400, path);
    }
  }
});

test('a 2026-07-28 client lists the five skills, and every file reads back with the digest and size listed', async () => {
  const handler = await hostHandler();
  const client = await connect(handler, { modern: true });
  assert.equal(client.getNegotiatedProtocolVersion(), '2026-07-28');
  const capabilities = client.getServerCapabilities();
  assert.ok(capabilities.resources, 'skills need the resources capability');
  assert.ok(capabilities.extensions?.['io.modelcontextprotocol/skills'], 'the skills extension is declared');

  const skills = new SkillsClient(client);
  assert.equal(skills.supported, true);
  const listing = await skills.list();
  assert.deepEqual(listing.invalid, []);
  assert.equal(listing.nextCursor, undefined);
  assert.equal(listing.ttlMs, REMOTE_SKILLS_CACHE_HINT.ttlMs);
  assert.equal(listing.cacheScope, REMOTE_SKILLS_CACHE_HINT.cacheScope);
  assert.ok(Buffer.byteLength(JSON.stringify(listing.skills)) <= 512 * 1024, 'the listing is over 512 KiB');
  assert.deepEqual(listing.skills.map((skill) => skill.frontmatter.name), SKILL_NAMES);

  const files = remoteSkillFiles();
  for (const skill of listing.skills) {
    const name = skill.frontmatter.name;
    assert.equal(skill.uri, `skill://${name}/SKILL.md`);
    const front = /^---\n([\s\S]*?)\n---\n/.exec(files[`${name}/SKILL.md`])[1];
    assert.deepEqual(skill.frontmatter, yaml.load(front), `${name}: frontmatter`);
    // The manifest, checked against the files themselves rather than the SDK's own digests.
    const own = Object.keys(files)
      .filter((path) => path.startsWith(`${name}/`))
      .map((path) => ({ uri: `skill://${path}`, digest: sha256(files[path]), size: bytesOf(files[path]).length }))
      .sort((a, b) => (a.uri < b.uri ? -1 : 1));
    assert.deepEqual(
      skill.resources.map(({ uri, digest, size }) => ({ uri, digest, size })),
      own,
      `${name}: manifest`,
    );

    const { skill: got } = await skills.get(skill.uri);
    assert.deepEqual(got, skill, `${name}: skills/get`);
    for (const { uri } of skill.resources) {
      const file = await skills.read(got, uri);
      assert.equal(file.verified, true, uri);
      assert.equal(file.text, files[uri.slice('skill://'.length)], uri);
    }
  }

  // An unknown skill is invalid params, which stops a host from loading it.
  await assert.rejects(skills.get('skill://no-such-skill/SKILL.md'), (err) => err.code === -32602);
  await client.close();
  await handler.close();
});

test('on 2026-07-28 the tools and instructions are the pinned remote surface', async () => {
  const handler = await hostHandler();
  const discover = (await rpc(handler, 'modern', 'server/discover')).result;
  assert.deepEqual(discover.supportedVersions, ['2026-07-28']);
  assert.equal(discover.instructions, SNAPSHOT.instructions);
  assert.deepEqual(discover.capabilities, {
    ...SNAPSHOT.capabilities,
    resources: { listChanged: true },
    extensions: { 'io.modelcontextprotocol/skills': { directoryRead: true } },
  });
  const listed = (await rpc(handler, 'modern', 'tools/list')).result;
  assert.deepEqual(listed.tools, SNAPSHOT.tools);
  // The list depends on the caller (workspaceId field, calendar app), so no shared cache may keep it.
  assert.equal(listed.cacheScope, 'private');
  assert.equal(listed.ttlMs, 0);
  await handler.close();
});

test('a 2025-11-25 or 2025-06-18 client sees the surface it has today, without skills', async () => {
  const handler = await hostHandler();
  for (const version of ['2025-11-25', '2025-06-18']) {
    const init = (
      await rpc(handler, version, 'initialize', {
        protocolVersion: version,
        capabilities: {},
        clientInfo: { name: 'skills-over-mcp', version: '0.0.0' },
      })
    ).result;
    assert.equal(init.protocolVersion, version);
    assert.deepEqual(init.capabilities, SNAPSHOT.capabilities, version);
    assert.equal(init.instructions, SNAPSHOT.instructions, version);
    assert.deepEqual((await rpc(handler, version, 'tools/list')).result.tools, SNAPSHOT.tools, version);
    assert.equal((await rpc(handler, version, 'skills/list')).error?.code, -32601, version);
  }
  await handler.close();
});

test('with stepUp, a token without the tool\'s scope gets the step-up 403 before the call runs, on either revision', async () => {
  for (const era of ['modern', '2025-11-25', '2025-06-18']) {
    const { port, calls } = backend();
    const handler = await hostHandler({ port, stepUp: true });
    const call = { name: 'list_inbox_conversations', arguments: {} };
    const refused = await post(handler, era, 'tools/call', call, token(['posts:read']));
    assert.equal(refused.status, 403, era);
    const challenge = parseChallenge(refused.challenge);
    assert.equal(challenge.error, 'insufficient_scope', era);
    // Every scope the user still needs: the token's and the tool's.
    assert.equal(challenge.scope, 'posts:read inbox:read', era);
    assert.equal(challenge.resource_metadata, PRM, era);
    assert.equal(challenge.error_description, 'This action needs the inbox:read permission', era);
    assert.deepEqual(calls, [], `${era}: the backend is never called`);

    // With the scope, the same call runs.
    const allowed = await post(handler, era, 'tools/call', call, token(['posts:read', 'inbox:read']));
    assert.equal(allowed.status, 200, era);
    assert.equal(allowed.message.result.isError, undefined, era);
    assert.deepEqual(calls, ['listInboxConversations'], era);
    await handler.close();
  }
});

test('the step-up 403 asks for the scopes each tool lists, the one list the backend checks', async () => {
  const handler = await hostHandler({ stepUp: true });
  const tools = buildTools({ binding: 'remote', withWorkspaceField: true, confirmGate: { secret: SECRET } });
  assert.equal(tools.length, SNAPSHOT.tools.length);
  for (const tool of tools) {
    const scopes = tool.securitySchemes[0].scopes;
    const res = await post(handler, 'modern', 'tools/call', { name: tool.name, arguments: {} }, token([]));
    if (!scopes.length) {
      assert.equal(res.status, 200, tool.name);
      continue;
    }
    assert.equal(res.status, 403, tool.name);
    assert.equal(parseChallenge(res.challenge).scope, scopes.join(' '), tool.name);
  }
  await handler.close();
});

test('the challenge goes in the tool result without stepUp, and after a refusal the token\'s scopes already cover', async () => {
  // Without stepUp, the call runs and the backend's refusal becomes the in-result challenge.
  const refusing = backend(['listInboxConversations']);
  let handler = await hostHandler({ port: refusing.port });
  for (const modern of [true, false]) {
    const client = await connect(handler, { modern, authInfo: token(['posts:read']) });
    const result = await client.callTool({ name: 'list_inbox_conversations', arguments: {} });
    assert.equal(result.isError, true);
    const challenge = parseChallenge(result._meta['mcp/www_authenticate'][0]);
    assert.equal(challenge.scope, 'posts:read inbox:read', `modern: ${modern}`);
    assert.equal(challenge.resource_metadata, PRM);
    await client.close();
  }
  assert.deepEqual(refusing.calls, ['listInboxConversations', 'listInboxConversations']);
  await handler.close();

  // With stepUp and the scope granted, a backend refusal can't be fixed by asking again: a plain error.
  handler = await hostHandler({ port: backend(['listInboxConversations']).port, stepUp: true });
  const client = await connect(handler, { modern: true, authInfo: token(['posts:read', 'inbox:read']) });
  const result = await client.callTool({ name: 'list_inbox_conversations', arguments: {} });
  assert.equal(result.isError, true);
  assert.equal(result._meta?.['mcp/www_authenticate'], undefined);
  assert.equal(result.content[0].text, 'Insufficient scope.');
  await client.close();
  await handler.close();
});

test('with stepUp, a session without a token (a workspace API key) is never challenged up front', async () => {
  const { port, calls } = backend();
  const handler = await hostHandler({ port, stepUp: true });
  for (const era of ['modern', '2025-11-25']) {
    const res = await post(handler, era, 'tools/call', { name: 'list_inbox_conversations', arguments: {} });
    assert.equal(res.status, 200, era);
    assert.equal(res.challenge, null, era);
  }
  assert.deepEqual(calls, ['listInboxConversations', 'listInboxConversations']);
  await handler.close();
});

test('the calendar app works on SDK v2: the view reads with its _meta, and its entrypoints list their icons', async () => {
  const handler = await hostHandler({ app: true });
  for (const era of ['modern', '2025-11-25']) {
    const tools = (await rpc(handler, era, 'tools/list')).result.tools;
    assert.deepEqual(
      tools.filter((tool) => tool.icons).map((tool) => tool.name),
      ['open_postfast', 'postfast_tab'],
      era,
    );
  }
  const client = await connect(handler, { modern: true });
  const read = await client.readResource({ uri: APP_RESOURCE_URI });
  const [view] = read.contents;
  assert.equal(view.mimeType, 'text/html;profile=mcp-app');
  assert.match(view.text, /^<!doctype html>/i);
  assert.deepEqual(view._meta.ui.csp.resourceDomains, [APP.mediaOrigin]);
  assert.equal(view._meta.ui.domain, APP.domain);
  // Skills and the view share resources/list.
  const { resources } = await client.listResources();
  assert.deepEqual(
    resources.map((resource) => resource.uri),
    [APP_RESOURCE_URI, ...SKILL_NAMES.map((name) => `skill://${name}/SKILL.md`)],
  );
  await client.close();
  await handler.close();
});

test('the stdio server answers a 2026-07-28 client and the 2025 handshake, with its own tools and no skills', async () => {
  for (const modern of [true, false]) {
    const client = new Client(
      { name: 'skills-over-mcp', version: '0.0.0' },
      modern ? { versionNegotiation: { mode: 'auto' } } : {},
    );
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [STDIO],
        env: { ...getDefaultEnvironment(), POSTFAST_API_KEY: 'not-a-real-key' },
      }),
    );
    try {
      const version = client.getNegotiatedProtocolVersion();
      if (modern) assert.equal(version, '2026-07-28');
      else assert.match(version, /^2025-/);
      const capabilities = client.getServerCapabilities();
      assert.equal(capabilities.resources, undefined, version);
      assert.equal(capabilities.extensions, undefined, version);
      const { tools } = await client.listTools();
      assert.deepEqual(tools.map((tool) => tool.name), STDIO_TOOLS, version);
    } finally {
      await client.close();
    }
  }
});

test('a CommonJS host passes its SDK v2 server to the catalog without a cast, and an SDK v1 server is refused', () => {
  // test/types compiles like the host (nodenext); tsc exits non-zero on any type error.
  execFileSync(join(ROOT, 'node_modules/.bin/tsc'), ['-p', join(ROOT, 'test/types/tsconfig.json')], {
    cwd: ROOT,
    encoding: 'utf8',
  });
});
