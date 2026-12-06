#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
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
  const server = new McpServer(
    {
      name: 'postfast',
      version: '0.17.1',
    },
    { instructions: instructionsFor('stdio') },
  );

  registerCatalogTools(server, { binding: 'stdio', port: new RestAdapter() });

  await server.connect(new StdioServerTransport());
}
