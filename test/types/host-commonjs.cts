// A CommonJS host compiled like social-schedule-mcp (nodenext): its McpServer
// comes from the SDK's CommonJS typings, and the catalog takes it without a cast.
import { McpServer } from '@modelcontextprotocol/server';
import { McpServer as V1McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerCatalogTools, type BackendPort, type CatalogServer } from 'postfast-mcp/core';

declare const port: BackendPort;

const server = new McpServer({ name: 'host', version: '0.0.0' });
registerCatalogTools(server, {
  binding: 'remote',
  port,
  withWorkspaceField: true,
  confirmGate: { secret: 'a-confirm-secret-of-thirty-two-chars' },
  scopeChallenge: { resourceMetadataUrl: 'https://mcp.example.com/.well-known/oauth-protected-resource/mcp', stepUp: true },
});
export const catalogServer: CatalogServer = server;

// Negative control: an SDK v1 server doesn't fit.
// @ts-expect-error
export const v1Server: CatalogServer = new V1McpServer({ name: 'host', version: '0.0.0' });
