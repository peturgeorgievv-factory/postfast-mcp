#!/usr/bin/env node
// Copies the directory plugin's skills into dist/remote-skills, where
// remoteSkillFiles() reads them inside the npm package. Files whose names
// start with a dot stay out, as the SDK leaves them out of a skills catalog.
import { cpSync, rmSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = fileURLToPath(new URL('../plugins/postfast/skills/', import.meta.url));
const to = fileURLToPath(new URL('../dist/remote-skills/', import.meta.url));

rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true, filter: (path) => !basename(path).startsWith('.') });
