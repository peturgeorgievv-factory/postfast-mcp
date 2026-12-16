#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { registerCatalogTools } from '../core/build-tools.js';
import { instructionsFor } from '../core/instructions.js';
import { MISSING_API_KEY_MESSAGE, RestAdapter, hasApiKey } from './rest-adapter.js';

if (!hasApiKey()) {
  // No tool works without a key, so say how to get one and stop. stdout
  // carries the protocol, so the line goes to stderr. exitCode instead of
  // process.exit(), which can cut off a write to a pipe.
  console.error(MISSING_API_KEY_MESSAGE);
  process.exitCode = 1;
} else {
  const port = new RestAdapter();
  // serveStdio answers both the 2026-07-28 opening and the 2025 handshake from this factory.
  serveStdio(() => {
    const server = new McpServer(
      {
        name: 'postfast',
        version: '0.18.0',
      },
      { instructions: instructionsFor('stdio') },
    );
    registerCatalogTools(server, { binding: 'stdio', port });
    return server;
  });
}
