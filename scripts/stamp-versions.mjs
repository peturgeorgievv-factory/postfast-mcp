#!/usr/bin/env node
// Propagates package.json's version (already bumped by `changeset version`)
// across every other spot that carries it. Runs as part of `npm run version`,
// so the Version Packages PR ships all stamps in one commit.
//
// Stamps: manifest.json, server.json (top-level + packages[]),
// .claude-plugin/plugin.json (plugin update detection keys off this file's
// version inside the npm package; its MCP launcher is pinned to
// postfast-mcp@<version> too), .claude-plugin/marketplace.json (plugins[]),
// .cursor-plugin/plugin.json and gemini-extension.json (version and launcher
// pin, as for the Claude Code plugin), plugin.json and mcp.json (the Agent
// Plugins power: its version, and a launcher pinned to postfast@<version>),
// lhm.plugin.json (the LobeHub listing's manifest, top-level version only),
// packages/postfast/package.json (the `postfast` package: its version and its
// exact postfast-mcp pin), src/stdio/index.ts, and package-lock.json
// (regenerated via npm).
// JSON files are edited textually to preserve their checked-in formatting;
// in each of them every `"version": "x.y.z"` key is one of our stamps
// ("manifest_version" and dependency ranges never match the pattern).

import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`package.json version "${version}" is not x.y.z — aborting`);
  process.exit(1);
}

console.log(`Stamping ${version}`);

/** Replace every "version": "x.y.z" stamp in a JSON file, preserving formatting. */
function stampJson(relPath) {
  const path = join(root, relPath);
  const raw = readFileSync(path, 'utf8');
  const stamped = raw.replace(/("version":\s*")\d+\.\d+\.\d+(")/g, `$1${version}$2`);
  if (stamped === raw && !raw.includes(`"version": "${version}"`)) {
    console.error(`${relPath}: no version stamp found — aborting`);
    process.exit(1);
  }
  JSON.parse(stamped); // sanity: still valid JSON
  writeFileSync(path, stamped);
  console.log(`  ${relPath}`);
}

/**
 * Pin a plugin's MCP launcher (`npx -y postfast-mcp@x.y.z`, or the `postfast`
 * package for the Agent Plugins power) to this version. A floating spec runs
 * whatever the registry serves at session start, which pinning the plugin
 * source to a commit does not fix, so every launcher arg naming the package
 * must come out exact. Returns the stamped text without writing it, so every
 * launcher is checked before any file is written: a missing or floating
 * launcher in any manifest aborts with nothing changed.
 */
function pinLauncher(relPath, pkg = 'postfast-mcp') {
  const path = join(root, relPath);
  const raw = readFileSync(path, 'utf8');
  const stamped = raw.replace(new RegExp(`("${pkg}@)\\d+\\.\\d+\\.\\d+(")`, 'g'), `$1${version}$2`);
  const launchers = Object.values(JSON.parse(stamped).mcpServers ?? {})
    .flatMap((server) => server?.args ?? [])
    .filter((arg) => typeof arg === 'string' && new RegExp(`^${pkg}(@|$)`).test(arg));
  if (launchers.length === 0 || launchers.some((arg) => arg !== `${pkg}@${version}`)) {
    console.error(
      `${relPath}: MCP launcher must be pinned as "${pkg}@x.y.z" (found: ${launchers.join(', ') || 'none'}), aborting`,
    );
    process.exit(1);
  }
  return { relPath, path, stamped, pkg };
}

/**
 * Stamp only the top-level "version" of a machine-formatted JSON file whose
 * other fields (the tool schemas in LobeHub's manifest) are not ours to touch.
 * The file is written back in the format it is generated in.
 */
function stampTopLevelVersion(relPath) {
  const path = join(root, relPath);
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (typeof data.version !== 'string') {
    console.error(`${relPath}: no top-level "version" found, aborting`);
    process.exit(1);
  }
  data.version = version;
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`  ${relPath}`);
}

/**
 * The `postfast` package runs this server through an exact dependency, so its
 * version and its postfast-mcp pin both move with ours. Returns the stamped
 * text without writing it, like pinLauncher.
 */
function stampAliasPackage(relPath) {
  const path = join(root, relPath);
  const stamped = readFileSync(path, 'utf8')
    .replace(/("version":\s*")\d+\.\d+\.\d+(")/, `$1${version}$2`)
    .replace(/("postfast-mcp":\s*")\d+\.\d+\.\d+(")/, `$1${version}$2`);
  const alias = JSON.parse(stamped);
  if (alias.version !== version || alias.dependencies?.['postfast-mcp'] !== version) {
    console.error(
      `${relPath}: needs "version" and an exact "postfast-mcp" dependency (found ${alias.version} and ${alias.dependencies?.['postfast-mcp']}), aborting`,
    );
    process.exit(1);
  }
  return { relPath, path, stamped };
}

// The power at the repository root launches the bare `postfast` package: Agent
// Plugins starts a server in the plugin root, an unbuilt copy of this
// repository, where `npx postfast-mcp@<version>` runs that copy and fails.
const pinned = [
  ...['.claude-plugin/plugin.json', '.cursor-plugin/plugin.json', 'gemini-extension.json'].map((p) => pinLauncher(p)),
  pinLauncher('mcp.json', 'postfast'),
];
const aliasPackage = stampAliasPackage('packages/postfast/package.json');
for (const { relPath, path, stamped, pkg } of pinned) {
  writeFileSync(path, stamped);
  console.log(`  ${relPath} (launcher ${pkg}@${version})`);
}
writeFileSync(aliasPackage.path, aliasPackage.stamped);
console.log(`  ${aliasPackage.relPath} (pin postfast-mcp@${version})`);
stampJson('manifest.json');
stampJson('server.json');
stampJson('.claude-plugin/plugin.json');
stampJson('.claude-plugin/marketplace.json');
stampJson('.cursor-plugin/plugin.json');
stampJson('gemini-extension.json');
stampJson('plugin.json');
stampTopLevelVersion('lhm.plugin.json');

// src/stdio/index.ts — the MCP server's self-reported version literal.
const indexPath = join(root, 'src/stdio/index.ts');
const indexSrc = readFileSync(indexPath, 'utf8');
const stampedIndex = indexSrc.replace(/version: '\d+\.\d+\.\d+'/, `version: '${version}'`);
if (!stampedIndex.includes(`version: '${version}'`)) {
  console.error('src/stdio/index.ts: version literal not found — aborting (lockfile not touched)');
  process.exit(1);
}
writeFileSync(indexPath, stampedIndex);
console.log('  src/stdio/index.ts');

// package-lock.json — regenerate both version fields from package.json.
execSync('npm install --package-lock-only', { cwd: root, stdio: 'inherit' });
console.log('  package-lock.json');

console.log(`\nStamped ${version} everywhere.`);
