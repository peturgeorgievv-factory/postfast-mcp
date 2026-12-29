// The packages that ship the directory plugin's skills to another client
// (scripts/sync-client-skills.mjs). A copy may differ from the source only in
// the sentences that script lists, and each package's README says what the
// tools can change in the directory plugin's words. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_TOOLS, buildTools } from '../dist/core/index.js';
import { CLIENT_SKILLS, clientSkillFiles } from '../scripts/sync-client-skills.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const REMOTE_TOOLS = new Set(
  buildTools({ binding: 'remote', withWorkspaceField: true, confirmGate: { secret: 'client-skills-test-secret-32-chars' } })
    .map((tool) => tool.name),
);
const VERBS = [...new Set(ALL_TOOLS.map((tool) => tool.name.split('_')[0]))].join('|');
/** The list under "What the PostFast tools can do", which each tool change updates in the directory plugin. */
const changes = (path) => /## What the PostFast tools can do\n[\s\S]*?\n\n((?:- \*\*.+\n)+)/.exec(read(path))?.[1];
// An API key acts for the workspace, not for a member, so no role limits it.
const ADMINS_ONLY = ' Only workspace admins can manage webhook endpoints.';
const API_KEY_PACKAGES = ['packages/dsh-postfast'];

for (const folder of Object.keys(CLIENT_SKILLS)) {
  test(`${folder} is the directory plugin's skills in step (npm run sync:skills)`, () => {
    const files = clientSkillFiles(folder);
    const shipped = readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => !entry.isDirectory())
      .map((entry) => {
        // A client copies the folder alone, so a link out of it would break.
        assert.ok(entry.isFile(), `${entry.name} is not a regular file`);
        return relative(join(ROOT, folder), join(entry.parentPath, entry.name)).split(sep).join('/');
      });
    assert.deepEqual(shipped.sort(), [...files.keys()].sort());
    for (const [file, text] of files) {
      assert.equal(readFileSync(join(ROOT, folder, file), 'utf8'), text, `${file} is behind: run npm run sync:skills`);
    }
  });

  test(`${dirname(folder)}/README.md names tools of the hosted server and says what they can change`, () => {
    const readme = `${dirname(folder)}/README.md`;
    const named = [...read(readme).matchAll(new RegExp(`\\b(?:${VERBS})_[a-z_]*[a-z]\\b`, 'g'))].map(([name]) => name);
    assert.deepEqual(named.filter((name) => !REMOTE_TOOLS.has(name)), []);
    const source = changes('plugins/postfast/README.md');
    assert.ok(source.includes(ADMINS_ONLY));
    assert.equal(changes(readme), API_KEY_PACKAGES.includes(dirname(folder)) ? source.replace(ADMINS_ONLY, '') : source);
  });
}
