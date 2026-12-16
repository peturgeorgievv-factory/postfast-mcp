// An ESM host: its McpServer comes from the SDK's ESM typings, and the catalog takes it without a cast.
import { McpServer } from '@modelcontextprotocol/server';
import { registerCatalogTools, type BackendPort, type CatalogServer } from 'postfast-mcp/core';

declare const port: BackendPort;

const server = new McpServer({ name: 'host', version: '0.0.0' });
registerCatalogTools(server, { binding: 'stdio', port });
export const catalogServer: CatalogServer = server;
