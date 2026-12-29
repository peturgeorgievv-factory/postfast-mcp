#!/usr/bin/env node
// Copies the directory plugin's skills into the packages that ship them to
// another client, changing only the sentences that are wrong there. Run
// `npm run sync:skills` after a skill changes; test/client-skills.test.mjs
// fails while a copy is behind.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SOURCE = join(ROOT, 'plugins', 'postfast', 'skills');

const SIGN_IN =
  "PostFast is not connected in this app yet, or its sign-in lapsed. Ask the user to add or reconnect PostFast in their app's connector or app settings and sign in with their PostFast account. While signing in they choose the workspace this connection uses by default. Then try again.";
const NO_ACCOUNT =
  "say that PostFast works with an existing PostFast account and that they need one to use it here. Don't link to sign-up, plans or pricing.";
const RULES_PATH = "(`../schedule-posts/references/platform-rules.md` from this skill's folder)";
const LOCAL_FILE =
  '- A file in the conversation: `upload_media`. If your app can attach the file to the tool call, pass it as `file`. Otherwise pass its bytes as base64 in `data` with its MIME type in `contentType`, which suits images of a few MB. For a video or a large file you can\'t attach, ask for a public https link that downloads the file, and use `upload_from_url`.';
// A terminal agent would have to write every byte of the file into the call.
const LOCAL_FILE_BY_LINK =
  "- A file on the user's computer: ask for a public https link that downloads it, and use `upload_from_url`. A file can't be attached to a tool call here, and `upload_media` with the bytes as base64 in `data` suits only images of a few KB.";

/** Each package's skills folder, with its replacements: file, source text, its text there. */
export const CLIENT_SKILLS = {
  'plugins/hermes/skills': [
    [
      'get-started/SKILL.md',
      SIGN_IN,
      'PostFast is not connected in Hermes yet, or its sign-in lapsed. Ask the user to run `hermes mcp login postfast` in a terminal and sign in with their PostFast account. While signing in they choose the workspace this connection uses by default. Then they start a new chat, or send `/reload mcp` in this one, and you try again.',
    ],
    // Hermes opens a file only inside the skill that is loaded, so a path through `..` is refused.
    ['repurpose-content/SKILL.md', RULES_PATH, '(`references/platform-rules.md` in that skill)'],
    ['schedule-posts/SKILL.md', LOCAL_FILE, LOCAL_FILE_BY_LINK],
  ],
  'packages/dsh-postfast/skills': [
    [
      'get-started/SKILL.md',
      SIGN_IN,
      'PostFast has no API key in this app yet, or the key was refused. Ask the user to save one, and tell them not to paste it into this chat. They get it in PostFast (https://app.postfa.st), under **API** in the sidebar. A workspace has one key, shown only when it is generated, and generating a new one stops the old one everywhere it is used. In DeepSeek Harness they open **Plugins**, turn on **Connectors** (under Experimental) if it is off, open `postfast` under Connectors, paste the key into **Token** and save. Or they put `POSTFAST_API_KEY=` and the key in `~/.dsh/.env` and restart DeepSeek Harness. Then try again.',
    ],
    ['get-started/SKILL.md', NO_ACCOUNT, 'they can create one at https://postfa.st, with a 7-day free trial and no card.'],
    ['schedule-posts/SKILL.md', LOCAL_FILE, LOCAL_FILE_BY_LINK],
  ],
};

/** The skill files a package ships: path from its skills folder, and text. */
export function clientSkillFiles(folder) {
  const files = new Map(
    readdirSync(SOURCE, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => {
        const path = join(entry.parentPath, entry.name);
        return [relative(SOURCE, path).split(sep).join('/'), readFileSync(path, 'utf8')];
      }),
  );
  for (const [file, from, to] of CLIENT_SKILLS[folder]) {
    const parts = files.get(file)?.split(from) ?? [];
    if (parts.length !== 2) {
      throw new Error(`${folder}: the text to replace is not in ${file} exactly once: "${from.slice(0, 60)}..."`);
    }
    files.set(file, parts.join(to));
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const folder of Object.keys(CLIENT_SKILLS)) {
    const files = clientSkillFiles(folder);
    rmSync(join(ROOT, folder), { recursive: true, force: true });
    for (const [file, text] of files) {
      const path = join(ROOT, folder, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    console.log(`${folder}: ${files.size} files`);
  }
}
