import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The directory plugin's skills, written for the remote surface; the build copies them here.
const SKILLS_DIR = fileURLToPath(new URL('../remote-skills/', import.meta.url));

/**
 * The skills the hosted server serves through the MCP Skills extension
 * (`io.modelcontextprotocol/skills`). Keys are paths under the skills folder,
 * such as `schedule-posts/SKILL.md`; values are the files' text. This is the
 * record the SDK's `memorySkillFiles()` takes: build the catalog once with
 * `SkillsExtension.load(memorySkillFiles(remoteSkillFiles()), { strict: true,
 * cacheHint: REMOTE_SKILLS_CACHE_HINT })` and attach it to each server that
 * serves revision 2026-07-28, before it connects. Read once; files whose
 * names start with a dot are left out, as the SDK leaves them out of a catalog.
 */
export function remoteSkillFiles(): Readonly<Record<string, string>> {
  skillFiles ??= Object.freeze(readSkills(SKILLS_DIR, ''));
  return skillFiles;
}

/** Cache fields for the skills methods and files: the same for every user, and they change only with a release. */
export const REMOTE_SKILLS_CACHE_HINT = Object.freeze({
  ttlMs: 3_600_000,
  cacheScope: 'public',
} as const);

let skillFiles: Readonly<Record<string, string>> | undefined;

function readSkills(dir: string, prefix: string): Record<string, string> {
  const files: Record<string, string> = {};
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    if (entry.isDirectory()) {
      Object.assign(files, readSkills(join(dir, entry.name), `${prefix}${entry.name}/`));
    } else if (entry.isFile()) {
      files[`${prefix}${entry.name}`] = readFileSync(join(dir, entry.name), 'utf8');
    }
  }
  return files;
}
