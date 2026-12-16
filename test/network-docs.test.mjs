// docs/<network>-mcp.md: one page per network PostFast posts to, linked from
// the top of the README, saying what the tools do on that network. The pages
// are checked against the catalog: the networks the server instructions name,
// every tool, field and value a page writes as code, and each network's limits
// in the server instructions. A catalog change that adds a network, renames a
// tool or a control, or changes a limit fails here until the pages say the
// same. Run with `npm test` (needs the build).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { buildTools, instructionsFor } from '../dist/core/index.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));
const BLOB = 'https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/';

/** Each network as the server instructions name it, with its page and its heading. */
const PAGES = {
  X: ['docs/x-twitter-mcp.md', 'X (Twitter)'],
  Instagram: ['docs/instagram-mcp.md', 'Instagram'],
  Facebook: ['docs/facebook-mcp.md', 'Facebook'],
  TikTok: ['docs/tiktok-mcp.md', 'TikTok'],
  LinkedIn: ['docs/linkedin-mcp.md', 'LinkedIn'],
  YouTube: ['docs/youtube-mcp.md', 'YouTube'],
  Threads: ['docs/threads-mcp.md', 'Threads'],
  Pinterest: ['docs/pinterest-mcp.md', 'Pinterest'],
  Bluesky: ['docs/bluesky-mcp.md', 'Bluesky'],
  Telegram: ['docs/telegram-mcp.md', 'Telegram'],
  'Google Business Profile': ['docs/google-business-profile-mcp.md', 'Google Business Profile'],
};
const pages = () =>
  Object.entries(PAGES).map(([network, [path, heading]]) => ({ network, path, heading, text: read(path) }));

const INSTRUCTIONS = instructionsFor('stdio');
const paragraph = (start) => INSTRUCTIONS.split('\n\n').find((p) => p.startsWith(start)) ?? '';
/** "X, Instagram, ..., and Google Business Profile" -> names, without "(...)" notes. */
const names = (list) =>
  list
    .split(/,\s*(?:and\s+)?|\s+and\s+/)
    .map((name) => name.replace(/\s*\([^)]*\)/g, '').trim())
    .filter(Boolean)
    .sort();

/** The instructions' limits per network: { X: 'up to 4 images or 1 video ...', ... }. */
function limitsByNetwork() {
  const lines = paragraph('Per-platform limits').split('\n').filter((line) => line.startsWith('- '));
  const limits = {};
  for (const line of lines) {
    // One line can hold two networks: "Bluesky: ... video. Telegram: up to 10 ...".
    for (const part of line.slice(2).split(/\.\s+(?=[A-Z][A-Za-z ]+:)/)) {
      const [, label, rule] = /^([^:]+):\s*(.*)$/.exec(part) ?? [];
      if (label) for (const name of label.split(' / ')) limits[name.trim()] = rule;
    }
  }
  return limits;
}

/** Every tool name, input field and enum value of both surfaces, and their descriptions. */
function catalog() {
  const surfaces = [
    buildTools({ binding: 'stdio' }),
    buildTools({
      binding: 'remote',
      withWorkspaceField: true,
      confirmGate: { secret: 'network-docs-test-secret-0123456789' },
    }),
  ];
  const vocabulary = new Set();
  const text = [instructionsFor('stdio'), instructionsFor('remote')];
  const walk = (schema) => {
    const def = schema?._zod?.def;
    if (!def) return;
    if (schema.description) text.push(schema.description);
    if (def.type === 'object') {
      for (const [key, field] of Object.entries(schema.shape)) {
        vocabulary.add(key);
        walk(field);
      }
    } else if (def.type === 'enum') {
      for (const value of Object.values(def.entries)) vocabulary.add(String(value));
    } else if (def.type === 'array') walk(def.element);
    else if (def.type === 'pipe') [def.in, def.out].forEach(walk);
    else if (def.type === 'union') def.options.forEach(walk);
    else if (def.innerType) walk(def.innerType);
  };
  const tools = new Set();
  for (const tool of surfaces.flat()) {
    tools.add(tool.name);
    vocabulary.add(tool.name);
    text.push(tool.description);
    for (const [key, field] of Object.entries(tool.inputSchema.shape)) {
      vocabulary.add(key);
      walk(field);
    }
  }
  return { tools, vocabulary, text: text.join('\n') };
}

/** Inline code spans outside fenced blocks. */
const codeSpans = (markdown) =>
  [...markdown.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)].map(([, code]) => code);

test('there is one page for each network the server instructions name, and no other page', () => {
  const intro = /across (.+)\.$/.exec(INSTRUCTIONS.split('\n\n')[0])?.[1] ?? '';
  assert.deepEqual(names(intro), Object.keys(PAGES).sort());
  assert.deepEqual(
    readdirSync(new URL('../docs/', import.meta.url)).sort(),
    Object.values(PAGES).map(([path]) => path.slice('docs/'.length)).sort(),
  );
});

test('each page is headed "<network> MCP server" and opens with what the server does there', () => {
  for (const { network, path, heading, text } of pages()) {
    const [first, blank, opening] = text.split('\n');
    assert.equal(first, `# ${heading} MCP server`, path);
    assert.equal(blank, '', path);
    assert.match(opening, /^PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients /, path);
    assert.ok(opening.includes(network), `${path}: the opening names ${network}`);
  }
});

test('each page gives both ways to add the server, and says "listed in" for the directories', () => {
  for (const { path, text } of pages()) {
    for (const needed of ['`https://mcp.postfa.st/mcp`', '`npx -y postfast-mcp`', '`POSTFAST_API_KEY`', '`approve_posts`']) {
      assert.ok(text.includes(needed), `${path} names ${needed}`);
    }
    assert.match(text, /PostFast is listed in \[Claude's connector directory\]\(https:\/\/claude\.ai\/directory\/postfast\) and in the \[ChatGPT plugin directory\]\(https:\/\/chatgpt\.com\/plugins\/plugin_asdk_app_[0-9a-f]+\)/, path);
    assert.doesNotMatch(text, /\bofficial\b|\bverified\b/i, `${path}: PostFast is "listed in" a directory, never official or verified`);
    assert.doesNotMatch(text, /TikTok Business|Business API/, path);
    assert.doesNotMatch(text, /—/, `${path} has an em dash`);
    // Like the network pages on postfa.st: each network's limits, never a list of what PostFast lacks.
    assert.doesNotMatch(text, /^#+ .*\b(?:can(?:'|’)t|cannot|doesn(?:'|’)t) do\b/im, `${path} lists what PostFast lacks`);
  }
});

test('the README links every page above Quick Start, and every page links the others', () => {
  const readme = read('README.md');
  const top = readme.slice(0, readme.indexOf('## Quick Start'));
  assert.ok(top.length > 0);
  for (const { path, heading, text } of pages()) {
    assert.ok(top.includes(`[${heading} MCP server](${BLOB}${path})`), `README links ${path}`);
    for (const [other] of Object.values(PAGES).filter(([otherPath]) => otherPath !== path)) {
      assert.ok(text.includes(`](${other.slice('docs/'.length)})`), `${path} links ${other}`);
    }
  }
});

test('every relative link in a page leads to a page or a README heading', () => {
  const slug = (heading) => heading.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
  const anchors = new Set(
    read('README.md').split('\n').filter((line) => /^#{1,6} /.test(line)).map((line) => slug(line.replace(/^#+ /, ''))),
  );
  for (const { path, text } of pages()) {
    for (const [, target] of text.matchAll(/\]\(((?!https?:)[^)]+)\)/g)) {
      const [file, anchor] = target.split('#');
      assert.ok(existsSync(new URL(`../docs/${file}`, import.meta.url)), `${path}: ${target}`);
      if (anchor) assert.ok(file === '../README.md' && anchors.has(anchor), `${path}: ${target}`);
    }
  }
});

test('every tool, field and value a page writes as code is in the catalog', () => {
  const { tools, vocabulary, text } = catalog();
  const inText = (word) => new RegExp(`(?<![A-Za-z0-9_])${word}(?![A-Za-z0-9_])`).test(text);
  const TOOL_VERBS = /^(list|get|create|delete|update|upload|approve|search|generate|reply|send|set|mark|assign|preview|test)_/;
  for (const { path, text: page } of pages()) {
    for (const code of codeSpans(page)) {
      if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(code)) continue;
      for (const word of code.split('.')) {
        // Lowercase words are prose (`en`); identifiers carry a capital or an underscore.
        if (!/[A-Z_]/.test(word)) continue;
        if (TOOL_VERBS.test(word)) assert.ok(tools.has(word), `${path}: \`${word}\` is not a tool`);
        assert.ok(vocabulary.has(word) || inText(word), `${path}: \`${word}\` is not in the catalog`);
      }
    }
  }
});

test("each page states its network's limits as the server instructions give them", () => {
  const limits = limitsByNetwork();
  assert.deepEqual(Object.keys(limits).sort(), Object.keys(PAGES).sort());
  const media = paragraph('Media:');
  const required = names(/Media is REQUIRED on ([^;]*);/.exec(media)?.[1] ?? '');
  const textOnly = names(/; ([^;]*?) allow text-only posts/.exec(media)?.[1] ?? '');
  assert.deepEqual([...required, ...textOnly].sort(), Object.keys(PAGES).sort());
  const [, cap, telegramCap, blueskyCap] =
    /Videos are capped at (\d+)MB \(Telegram (\d+)MB, Bluesky (\d+)MB\)/.exec(media) ?? [];
  assert.ok(cap && telegramCap && blueskyCap);
  for (const { network, path, text } of pages()) {
    for (const number of limits[network].match(/\d[\d,]*\d|\d/g)) {
      assert.match(text, new RegExp(`(?<![\\d,])${number}(?!\\d|,\\d)`), `${path} states ${number} (${limits[network]})`);
    }
    if (required.includes(network)) assert.match(text, /even a draft/, `${path}: media is required, drafts included`);
    else assert.match(text, /Text-only posts work/, `${path}: text-only posts are allowed`);
    // Google Business Profile takes no video.
    const caps = { Telegram: telegramCap, Bluesky: blueskyCap, 'Google Business Profile': null };
    const videoCap = network in caps ? caps[network] : cap;
    const mb = (size) => new RegExp(`(?<![\\d,.])${size} MB`);
    if (videoCap) assert.match(text, mb(videoCap), `${path} states the ${videoCap} MB video cap`);
    if (videoCap !== cap) assert.doesNotMatch(text, mb(cap), `${path} has its own video cap, not ${cap} MB`);
  }
});

test('the pages stay out of the npm package and the .mcpb', () => {
  assert.ok(!pkg.files.some((entry) => entry === 'docs' || entry.startsWith('docs/')));
  assert.match(read('.mcpbignore'), /^\/docs\/$/m);
});
