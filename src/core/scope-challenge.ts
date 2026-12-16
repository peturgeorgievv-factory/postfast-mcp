import type { AuthInfo, CallToolResult, ScopeChallenge } from '@modelcontextprotocol/server';
import { LOOPBACK_HOSTS } from './shared.js';

/**
 * The access a remote tool needs, listed on the tool as `securitySchemes` and
 * mirrored in its `_meta.securitySchemes` for clients that read only `_meta`.
 * It is a hint for clients: the backend checks the token's scopes on every
 * call, whatever a client does with it.
 */
export interface SecurityScheme {
  type: 'oauth2';
  scopes: string[];
}

/**
 * What a host passes to answer a call the token's scopes don't cover with an
 * OAuth challenge. A backend scope refusal always becomes the challenge in
 * the tool result's `_meta["mcp/www_authenticate"]`.
 */
export interface ScopeChallengeOptions {
  /** The host's RFC 9728 protected resource metadata URL. */
  resourceMetadataUrl: string;
  /**
   * Also check the token's scopes against the tool's before the call runs,
   * and answer a call they don't cover with HTTP 403 and `WWW-Authenticate:
   * Bearer error="insufficient_scope"`: the MCP authorization spec's step-up,
   * for clients that re-authorize on it. The 403 asks for the token's scopes
   * and the tool's, and takes its `resource_metadata` from
   * `authInfo.resourceMetadataUrl`. Set it for the connections whose client
   * handles the step-up: other clients may treat any 403 as a failed call.
   */
  stepUp?: boolean;
}

export interface InsufficientScopeOptions {
  /** The host's RFC 9728 protected resource metadata URL. */
  resourceMetadataUrl: string;
  /** The scopes the refused call needs. */
  scopes: readonly string[];
  /**
   * The scopes the access token already has, when known. The challenge then
   * asks for them together with the missing ones, so a client that requests
   * exactly the challenge's scope never ends up with fewer than before.
   */
  grantedScopes?: readonly string[];
}

/**
 * Thrown by a host's port when the backend refuses a call because the access
 * token lacks a scope. registerCatalogTools() with `scopeChallenge` answers it
 * with insufficientScopeResult() for the tool's own scopes; without that
 * option it is an ordinary tool error carrying this message.
 */
export class InsufficientScopeError extends Error {
  constructor(message = 'This connection is not authorized for this action.') {
    super(message);
    this.name = 'InsufficientScopeError';
  }
}

/** By class or by name, so a second copy of this module in a host's tree still counts. */
export function isInsufficientScopeError(err: unknown): boolean {
  return (
    err instanceof InsufficientScopeError ||
    (err as { name?: unknown } | null | undefined)?.name === 'InsufficientScopeError'
  );
}

/**
 * Printable ASCII without space, quote or backslash: an RFC 6749 scope-token,
 * and safe inside a quoted header value.
 */
const isHeaderSafe = (value: unknown): value is string =>
  typeof value === 'string' && /^[\x21\x23-\x5B\x5D-\x7E]+$/.test(value);

/** Throws unless the URL is https (http only on a loopback host) and safe inside a quoted header value. */
export function assertScopeChallengeOptions(options: ScopeChallengeOptions): void {
  const value = options?.resourceMetadataUrl;
  let url: URL | undefined;
  try {
    url = new URL(value);
  } catch {
    url = undefined;
  }
  const secure =
    url?.protocol === 'https:' || (url?.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname));
  if (!url || !secure || !isHeaderSafe(value)) {
    throw new Error(
      `scopeChallenge.resourceMetadataUrl must be an https URL, such as https://example.com/.well-known/oauth-protected-resource; got ${JSON.stringify(value)}.`,
    );
  }
}

/**
 * The result for a call the token's scopes don't cover: an error whose
 * `_meta["mcp/www_authenticate"]` holds an RFC 6750 insufficient_scope
 * challenge pointing at the protected resource metadata, so a client can ask
 * the user for the missing scopes and retry. The text tells the model the same.
 */
export function insufficientScopeResult(options: InsufficientScopeOptions): CallToolResult {
  assertScopeChallengeOptions(options);
  const { needed, requested } = challengeScopes(options.scopes, options.grantedScopes);
  const params = [
    `resource_metadata="${options.resourceMetadataUrl}"`,
    'error="insufficient_scope"',
    `error_description="This action needs ${needed}"`,
    ...(requested.length ? [`scope="${requested.join(' ')}"`] : []),
  ];
  return {
    content: [
      {
        type: 'text',
        text: `This connection doesn't have permission for this action yet: it needs ${needed}. Reconnect PostFast and allow it, then try again.`,
      },
    ],
    isError: true,
    _meta: { 'mcp/www_authenticate': [`Bearer ${params.join(', ')}`] },
  };
}

/**
 * The step-up challenge for a call whose token lacks one of the tool's
 * scopes: the token's scopes and the tool's, since a client that re-authorizes
 * may not keep scopes it got in an earlier step-up. Undefined when the tool
 * needs no scope, the request carries no token (the host's sign-in check
 * answers that), the token's scopes are unknown, or it has every scope.
 */
export function stepUpChallenge(
  scopes: readonly string[],
  authInfo: AuthInfo | undefined,
): ScopeChallenge | undefined {
  const granted = authInfo?.scopes;
  if (!scopes.length || !Array.isArray(granted) || scopes.every((scope) => granted.includes(scope))) {
    return undefined;
  }
  const { needed, requested } = challengeScopes(scopes, granted);
  const [first, ...rest] = requested;
  return first === undefined
    ? undefined
    : { scopes: [first, ...rest], errorDescription: `This action needs ${needed}` };
}

/**
 * What a challenge for `scopes` names: the missing ones in words, and the
 * scope parameter (the granted scopes and the tool's, when the granted ones
 * are known). Scope values that could break the header are left out of it.
 */
function challengeScopes(
  scopes: readonly string[],
  grantedScopes: readonly string[] | undefined,
): { needed: string; requested: string[] } {
  const wanted = scopes.filter(isHeaderSafe);
  const granted = grantedScopes?.filter(isHeaderSafe);
  const missing = granted ? wanted.filter((scope) => !granted.includes(scope)) : [];
  const shown = missing.length ? missing : wanted;
  const needed = shown.length
    ? `the ${shown.join(', ')} permission${shown.length === 1 ? '' : 's'}`
    : 'more permissions';
  const requested = granted ? [...new Set([...granted, ...wanted])] : [];
  return { needed, requested };
}
