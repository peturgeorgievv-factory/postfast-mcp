import type {
  CallToolResult,
  Icon,
  JSONRPCRequest,
  ReadResourceResult,
  Result,
  ScopeChallengeHandler,
  ServerContext,
} from '@modelcontextprotocol/server';
import type { ZodObject } from 'zod';
import type { ResolvedToolAnnotations } from './tool-def.js';

/** What registerCatalogTools passes to `registerTool` for each tool. */
export interface CatalogToolConfig {
  title: string;
  description: string;
  inputSchema: ZodObject;
  annotations: ResolvedToolAnnotations;
  icons?: Icon[];
  scopeChallenge?: ScopeChallengeHandler;
  _meta?: Record<string, unknown>;
}

/** What registerAppResource passes to `registerResource` for the calendar view. */
export interface CatalogResourceConfig {
  title: string;
  description: string;
  mimeType: string;
  _meta: Record<string, unknown>;
}

/** Middleware around a request handler, as the SDK's `Protocol.use` takes it. */
export type CatalogMiddleware = (
  request: JSONRPCRequest,
  ctx: ServerContext,
  next: (request: JSONRPCRequest, ctx: ServerContext) => Promise<Result>,
) => Promise<Result>;

/**
 * The parts of an SDK v2 `McpServer` the catalog uses. Structural, so a server
 * from either of the SDK's module formats, ESM or CommonJS, fits without a cast.
 */
export interface CatalogServer {
  registerTool(
    name: string,
    config: CatalogToolConfig,
    callback: (args: Record<string, unknown>, ctx: ServerContext) => Promise<CallToolResult>,
  ): unknown;
  registerResource(
    name: string,
    uri: string,
    config: CatalogResourceConfig,
    read: () => Promise<ReadResourceResult>,
  ): unknown;
  readonly server: {
    use(method: string, middleware: CatalogMiddleware): unknown;
  };
}
