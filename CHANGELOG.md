# postfast-mcp

## 0.20.1

### Patch Changes

- `create_posts`: the description of `content` says that on an Instagram Story viewers see this text as a caption, and that an empty string shows none. Only this description changes.

## 0.20.0

### Minor Changes

- New tool `update_post`, on both bindings: it edits or reschedules one post that hasn't gone out (DRAFT, SCHEDULED or FAILED), so a post no longer has to be deleted and created again to change it. It takes the post's `id` and only what changes: `content`, `firstComment`, `mediaItems`, `scheduledAt` and `controls`. A field left out or sent as null keeps its value, an empty string removes the text or the first comment, an empty list removes the media, and `mediaItems` replaces the whole list. `controls` changes only the settings it names, with the names and values of `create_posts`' controls, and a setting set to null is cleared; a name that isn't one of those controls, or a value that `create_posts` would refuse, is refused before the call. To reschedule, send only `scheduledAt`; on a DRAFT or FAILED post it puts the post in the schedule, which is also how a failed post is retried. The account, the status and the approval don't change: a post that is publishing or published is refused with HTTP 403, and an APPROVED post goes out with the edit at its time. On the hosted binding, where every post waits for `approve_posts`, the description says to show the user the current and new values and to call it on an APPROVED post only after they say yes. The tool overwrites data, so it is marked destructive (and idempotent), and it needs the `posts:write` scope.

  The server instructions on both bindings point changes and retries of failed posts at `update_post`, and `approve_posts` and `list_posts` say to give an overdue or failed post a new time with it instead of creating it again. The skills, the README, the `.mcpb` manifest and the LobeHub listing match. For hosts: the tool carries a `portMethod`, so an adapter without `updatePost(args: UpdatePostArgs, workspaceId)` skips it.

## 0.19.0

### Minor Changes

- Instagram: music on Reels. The new `list_instagram_audio` tool lists music, or creators' original sounds, for a connected Instagram account: what is trending, or a search by title or artist. `create_posts` takes four new controls: `instagramAudioId` (a track from that list), `instagramAudioLabel` (its name, shown in PostFast only), and `instagramAudioVolume` and `instagramVideoVolume` (1 to 100 for the music and for the video's own sound, 100 when omitted). Music goes only on Reels, which means a single video with `instagramPublishType` REEL or TIMELINE. A Story, a carousel or an image among the call's Instagram posts is refused with HTTP 400 `instagramMusic.reelsOnly`, which fails the whole call, so each track goes in its own call. An account that answers `instagramMusic.requiresReconnect` needs a one-time reconnect. The server instructions, the exported `PostControls` type, the skills, the README and the Instagram page match. For hosts: the tool carries a `portMethod`, so an adapter without `listInstagramAudio()` skips it.

### Patch Changes

- `generate_connect_link` describes PostFast's new Instagram sign-in. With `skipConnectPage`, an `INSTAGRAM` link first shows a short explanation of that sign-in, and after it the user always picks the accounts, even when there is only one. The return URL then lists every connected account in `accountIds`, as after the Facebook and LinkedIn step, and `accountId` is the first chosen account. The README and the social-media-post skill match. Only descriptions change.

## 0.18.0

### Minor Changes

- The stdio server and `postfast-mcp/core` move to MCP SDK v2 (`@modelcontextprotocol/server`), which needs Node 20 or later (`engines` and the `.mcpb`). The stdio server serves through `serveStdio`, so it answers protocol revision 2026-07-28 as well as the 2025 handshake. On both bindings every tool's input schema now names JSON Schema 2020-12 instead of draft-07, and tools no longer carry an `execution` field, which only stated the default (no task support); descriptions, input fields and server instructions are unchanged.

  For hosts, `registerCatalogTools()` now takes an SDK v2 `McpServer` (the structural `CatalogServer` type, which a server from the SDK's ESM or CommonJS build fits without a cast); an SDK v1 server no longer fits. Tool inputs are registered as zod objects (`ResolvedTool.inputSchema`), icons through `registerTool`, and each remote tool's top-level `securitySchemes` through `tools/list` middleware. Tools read the token from `ctx.http.authInfo`.

  New for the hosted binding:

  - `remoteSkillFiles()` and `REMOTE_SKILLS_CACHE_HINT`: the five skills of the directory plugin (get-started, manage-comments, performance-report, repurpose-content and schedule-posts), built into `dist/remote-skills`, for a host to serve through the MCP Skills extension (`io.modelcontextprotocol/skills`) on revision 2026-07-28: `SkillsExtension.load(memorySkillFiles(remoteSkillFiles()), { strict: true, cacheHint: REMOTE_SKILLS_CACHE_HINT })`, attached to each server built for that revision.
  - `scopeChallenge.stepUp`: a call whose token lacks one of the tool's scopes is answered before it runs with HTTP 403 and `WWW-Authenticate: Bearer error="insufficient_scope"`, naming the token's scopes and the tool's, with `resource_metadata` from `authInfo.resourceMetadataUrl`: the MCP authorization spec's step-up, for connections whose client re-authorizes on it. A backend scope refusal still becomes the challenge in the tool result's `_meta["mcp/www_authenticate"]`, and both forms take the scopes from the tool's `scopes`.

## 0.17.2

### Patch Changes

- 03d64fd: Facebook: `create_posts` no longer offers `facebookAllowComments` and `facebookPrivacy`. Facebook's API for publishing to Pages has no audience or comment setting, so neither was ever applied, and a post set to private would still go out public on the Page. The README controls table drops both.

## 0.17.1

### Patch Changes

- The repository is now also a Gemini CLI extension. `gemini-extension.json` runs the stdio server, pinned to this release like the Claude Code and Cursor plugins, and declares `POSTFAST_API_KEY` as a sensitive setting: Gemini CLI asks for it at install and keeps it in the system keychain. Gemini CLI also loads the two skills from `skills/`. `npm run version` stamps the manifest's version and launcher pin with the other manifests. `gemini extensions install https://github.com/peturgeorgievv-factory/postfast-mcp` installs the latest GitHub Release. Gemini CLI installs a release's only asset as the extension and cannot unpack the `.mcpb`, so every release now attaches a second asset, `postfast-mcp.mcpb.sha256`. With two assets, Gemini CLI installs the release's source archive instead. In the MCP Registry entry, the hosted remote now declares an optional, secret `Authorization` header. It takes `Bearer` followed by a workspace API key, and left empty, the client signs in with OAuth. The README gains a Gemini CLI section and the API-key route of the hosted connector. The MCP server and its tools are unchanged, and the manifest stays out of the npm package and the `.mcpb`.
- The stdio server started without `POSTFAST_API_KEY` (unset, empty or blank) now prints one line on stderr and exits with code 1, instead of throwing a stack trace: "POSTFAST_API_KEY is not set. Get a key in PostFast: open API in the sidebar and click Generate API Key. New to PostFast? Start the 7-day free trial at https://app.postfa.st". A key is checked only for being present, as before.

## 0.17.0

### Minor Changes

- Facebook: `create_posts` takes `controls.facebookIsAiGenerated`, which adds Facebook's "AI content" label to a Reel or a video Story (`facebookContentType` REEL, or STORY with a video). The API refuses it on any other Facebook post with HTTP 400 `facebookIsAiGenerated.contentType.notSupported`, which fails the whole call, so Facebook feed posts and photo Stories go in a separate call. The label is set at creation only. The descriptions of `tiktokIsAigc`, `instagramIsAiGenerated` and `youtubeContainsSyntheticMedia` name it as Facebook's equivalent, and the exported `PostControls` type, the social-media-post skill and the README match.

## 0.16.4

### Patch Changes

- Dependency security fixes, with no change to any tool description or server instruction. The MCP SDK range moves to `^1.32.2` and zod's to `^4.6.7`, and the lockfile moves the SDK's own dependencies to patched versions (cross-spawn 7.1.2, body-parser 2.4.0, fast-uri 3.1.9, hono 4.13.23, @hono/node-server 2.1.11, ip-address 10.7.7, qs 6.17.1), so the `.mcpb` bundle, which is built from the lockfile, ships them. With zod 4.6.7, two rendered input schemas change: `create_posts` lists `posts` as required, and the `email` pattern of `generate_connect_link` follows zod's current email check. Installs that resolve dependencies fresh, such as npx, already received these versions, so the surface they see doesn't change. Code that imports `postfast-mcp/core` needs zod 4.6.7 or later, which the new range asks for. The calendar view is rebuilt with vite 8.3.8, and its `@openai/mcp-extensions` dependency now uses the same zod as the rest of the package (through an `overrides` entry), so the view bundles a single, patched zod.

## 0.16.3

### Patch Changes

- `list_posts` describes `publishWarnings`, which the API returns on every post: one `{ step, code, message }` entry for each part of a published post that didn't go through (`FIRST_COMMENT`, `THUMBNAIL`, `CAPTIONS` or `PLAYLIST`), with a message ready to show to the user, or `[]` when there is none. The post itself stays `PUBLISHED`. Captions and playlist entries are there when the post publishes; first comment and thumbnail entries come later, usually within minutes, so the description says to read recent posts again later. It also describes each post's `platform`, which the API returns (null when the post's account has since been removed from PostFast), so the post's own platform is read from the post instead of from `list_accounts`; the README and the social-media-post skill say the same. The `firstComment` description of `create_posts` and the YouTube line of the server instructions say that a first comment needs `youtubePrivacy` `PUBLIC` (the default) or `UNLISTED`: a private video with a first comment is refused, which fails the whole request. The exported `SocialPost` type gains `platform` and `publishWarnings` (`PublishWarning`, `PublishWarningStep`), and `firstCommentError` is typed as the object the API returns (`FirstCommentError`) or null, marked deprecated in favour of the `FIRST_COMMENT` entry. The social-media-post skill gives the YouTube rule too. Both bindings; no schema changes.

## 0.16.2

### Patch Changes

- 1f1cbee: TikTok: the `tiktokPrivacy` description and the server instructions no longer say that videos follow the account's default privacy and photos default to public, which doesn't hold for every post. They now say the field is deprecated and not to be relied on to choose who sees a post: a private post goes as a draft (`tiktokIsDraft: true`), whose audience is picked when it is finished in the TikTok app. `tiktokIsDraft` gains a description: TikTok drops the caption, hashtags and post settings of a video draft, and a photo draft keeps its title and caption. The social-media-post skill and the README say the same.

## 0.16.1

### Patch Changes

- `generate_connect_link`'s `redirectUrl` description lists every return parameter: `needsBoard=true` when the Pinterest account has no board yet, `needsLocation=true` when the Google Business Profile account has no location yet, and `status=error` with `message` (plus `externalId`) when connecting fails.

## 0.16.0

### Minor Changes

- `generate_connect_link` takes `skipConnectPage`, for a link your own product opens: the user goes straight to the platform's login and, with `redirectUrl`, straight back to it when done, without the PostFast connect page. It needs exactly one platform in `platforms` and can't be combined with `sendEmail`; LinkedIn, Bluesky and Telegram links show the connect page anyway, and a Facebook link still stops at the Pages picker. Left out, links behave as before.

## 0.15.4

### Patch Changes

- 4fb96b8: The server is also published to npm as `postfast`, so `npx -y postfast` starts the same server as `npx -y postfast-mcp`, at the same version. The MCP Registry entry is now `st.postfa/postfast`, a name verified through PostFast's own domain, postfa.st, and it lists the `postfast` package next to the hosted server. Both packages declare that name in `mcpName`. The previous entry, `io.github.peturgeorgievv-factory/postfast-mcp`, keeps its versions up to 0.15.3 and is marked deprecated with a pointer to the new name. The tools, the server instructions and the hosted connector don't change.

## 0.15.3

### Patch Changes

- `youtubeThumbnailKey` gives the current thumbnail limits on both bindings: a JPEG or PNG image, up to 10 MB, at least 640 px wide, 16:9 (1280x720 or larger). The old text said 2 MB, which is below what PostFast accepts for any image and what YouTube now takes for a custom thumbnail. The `social-media-post` skill gives the same limits. No schema changes.

## 0.15.2

### Patch Changes

- The MCP Registry entry (`server.json`) now declares the hosted server, `https://mcp.postfa.st/mcp`, as a `streamable-http` remote next to the npm package. It needs no headers because the hosted server signs in with OAuth. The entry also gains the title "PostFast", the PostFast logo as its icon (512x512 PNG) and a website link, and its description now names what the server does on both transports. The npm package, the tools and the server instructions don't change.

## 0.15.1

### Patch Changes

- `list_webhook_deliveries` now describes `SKIPPED` correctly. PostFast skips a delivery that comes due, first attempt or retry, while its endpoint is off. A skipped row can therefore follow failed attempts; the old text said it was always dropped "before any attempt". The description also says that while an endpoint is off, its `PENDING` rows end as `SKIPPED` unless the endpoint is turned back on before they come due.

## 0.15.0

### Minor Changes

- Webhook endpoints: seven new tools on both bindings, for the URLs where PostFast sends signed events (Standard Webhooks) and for each endpoint's delivery log.

  - `list_webhook_endpoints`, `get_webhook_endpoint`, `create_webhook_endpoint`, `update_webhook_endpoint`, `delete_webhook_endpoint`, `test_webhook_endpoint` and `list_webhook_deliveries` are registered after `delete_posts`, so every existing tool keeps its position and its text. The server instructions don't change.
  - The descriptions carry what a model learns nowhere else. They cover the four event types (`post.published`; `post.failed`, sent only once a post has failed for good; `account.connected`, which includes reconnects; `account.disconnected`) and the fact that an endpoint receives every event of its types from the whole workspace. They give the URL rules (https, port 443, a public hostname with a dot) and the cap of 5 active endpoints. They explain that `create_webhook_endpoint` returns the signing secret only once, so it must go into the receiver right away, and how a receiver verifies deliveries. They state the delivery rules: a 2xx within 15 seconds counts; anything else is retried 7 times over about a day; a 410 Gone, or five days of failures, turns the endpoint off; and nothing that happened while it was off is sent later. They describe what `test_webhook_endpoint` sends with and without `sampleEvent`, and what each `webhook.*` error code and each delivery error code means.
  - Remote binding: every webhook tool declares the `webhooks:manage` scope and says only workspace admins can use it (others get `webhook.forbidden`). `create_webhook_endpoint` and `update_webhook_endpoint` accept only a URL the user gave and wait for the user's yes. Deleting an endpoint waits for the yes too, and a test is sent only when the user asks.
  - The seven `BackendPort` methods (`listWebhookEndpoints`, `getWebhookEndpoint`, `createWebhookEndpoint`, `updateWebhookEndpoint`, `deleteWebhookEndpoint`, `testWebhookEndpoint`, `listWebhookDeliveries`) are optional. A host whose adapter predates them skips these tools and logs a line. `postfast-mcp/core` exports the methods' argument types, `WEBHOOK_EVENTS` and the response types. The stdio adapter calls `/webhook-endpoints` and `GET /webhook-endpoints/{id}/deliveries` with the API key. For a deletion it returns `{ ok: true }`, as the hosted connector does.

## 0.14.0

### Minor Changes

- Hosted connector: one tool per comment operation, and each tool's OAuth scopes.

  - The remote binding replaces `prepare_inbox_action` and `confirm_inbox_action`, which picked a public reply, an Instagram private reply or a comment deletion with an `action` parameter, with one pair of tools per operation: `preview_comment_reply` → `reply_to_comment`, `preview_private_reply` → `send_private_reply` and `preview_comment_deletion` → `delete_comment`. A preview is read-only and calls nothing: it returns a signed `confirmToken` over the workspace, comment, operation and text. The second tool takes only its own operation's fields, carries its own annotations (a reply or a private reply is open-world but not destructive, a deletion is destructive), and refuses a token that is missing, expired, already used, or previewed for another comment, text, workspace or operation. A reply and a private reply send the token's id as the backend's idempotency key, so a repeat of one approval goes out once, also when it reaches another replica of the host or follows a timeout that hid a completed send. The server instructions, `list_inbox_items` and `set_inbox_item_state` name the new tools, and the directory plugin's `manage-comments` skill follows them. The stdio binding is unchanged.
  - Every remote tool lists `securitySchemes`, `[{ type: "oauth2", scopes: [...] }]` with the scopes the backend checks for its call, at the top level of its tools/list entry and in `_meta.securitySchemes`; `buildTools()` returns it as `ResolvedTool.securitySchemes`. The backend still checks scopes on every call.
  - `registerCatalogTools()` takes `scopeChallenge: { resourceMetadataUrl }`. When a port method throws the new `InsufficientScopeError`, the tool result is an error whose `_meta["mcp/www_authenticate"]` holds an RFC 6750 `insufficient_scope` challenge: the metadata URL, an `error_description` naming the missing scopes, and a `scope` of the token's granted scopes (from the request's `authInfo`) plus the tool's, so asking again never narrows a token. A refusal for scopes the token already has stays a plain error. `insufficientScopeResult()` builds the same result for hosts that run tools themselves. A reply, private reply or deletion refused this way keeps its token, so the same call goes through once the scope is granted.

## 0.13.1

### Patch Changes

- Instagram posts can carry at most 5 hashtags, the limit Instagram's Help Center gives. The Instagram line of the server instructions now says so on both bindings, and the directory plugin's platform rules state the same limit. No tool or schema changes.

## 0.13.0

### Minor Changes

- LinkedIn document posts:

  - The upload tools take PDF, Word and PowerPoint files (`application/pdf`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/vnd.ms-powerpoint`, `application/vnd.openxmlformats-officedocument.presentationml.presentation`). Such a file comes back as type `DOCUMENT`, and the tools say that its key goes in `controls.linkedinAttachmentKey`, never in `mediaItems`. The upload tools used to refuse these types, so a model had no way to get a key for `linkedinAttachmentKey` and published the post as text only. `upload_from_url` now says that a link to a document, like one to a caption file, must point to the file itself. The stdio `upload_media` maps local `.pdf`, `.doc`, `.docx`, `.ppt` and `.pptx` files, and `get_upload_urls` takes them with a count of 1.
  - `create_posts` describes `linkedinAttachmentKey` and `linkedinAttachmentTitle`, which had no descriptions. The key is an uploaded PDF, Word or PowerPoint file of at most 60 MB, which LinkedIn shows as pages to swipe through. A post can't carry both the document and `mediaItems`, and a post with both fails to publish. Without a title, the post shows "Document". The LinkedIn line of the server instructions says the same.
  - Core exports `DOCUMENT_MIME_TYPES`, and `uploadTypeFor()` returns `DOCUMENT` for these types. A host that classifies uploads with it accepts documents with no change of its own.

## 0.12.1

### Patch Changes

- Stdio errors now carry the API's reason. The API answers many errors with a code in `message` and the explanation in `description`, and the stdio server showed only the code: a model saw `media.invalidMedia` without "(not a timed UTF-8 SRT or WebVTT file)", or `youtubeLanguage.invalid` without the suggested codes. The description now follows the code ("PostFast API error (400): media.invalidMedia — Invalid media files: …"), and a 429 still ends with the Retry-After hint. The lockfile moves proxy-addr to 2.0.8 (GHSA-jqcg-44mw-7w3h), so the `.mcpb` bundle ships the fixed version; the stdio server never loads it. No tool, schema or instruction changes.

## 0.12.0

### Minor Changes

- YouTube video language and caption files:

  - `create_posts` gains two YouTube controls, which its schema used to drop. `youtubeLanguage` is the video's language as a BCP-47 code (`en`, `en-GB`, `es-419`, `pt-BR`, `zh-Hans`, …). It sets YouTube's Video language and its Title and description language, and an unknown code is rejected. `youtubeCaptionKey` is the key of an uploaded `.srt` or `.vtt` file, added after the upload as the video's caption track in that language. It requires `youtubeLanguage` and gives one track per post; the file must be timed SRT or WebVTT, UTF-8, at most 10 MB. If adding the captions fails, the video still publishes. Both descriptions say that controls apply to every post in a call, so videos in different languages need separate calls.
  - The upload tools take caption files (`application/x-subrip` for `.srt`, `text/vtt` for `.vtt`) and say that a `CAPTION` result goes in `controls.youtubeCaptionKey`, never in `mediaItems`. `upload_from_url` adds that a caption link must point to the file itself, since a share page doesn't work. The stdio `upload_media` maps local `.srt` and `.vtt` files to those types and returns type `CAPTION`; `get_upload_urls` takes them with a count of 1.
  - The server instructions' YouTube line names both controls.
  - `postfast-mcp/core` exports `CAPTION_MIME_TYPES`, `uploadTypeFor()` and the `UploadType` type, and `LocalUploadResult.type` can be `CAPTION`. On the remote binding, caption uploads work once the host's `uploadMedia` and `uploadFromUrl` accept the two caption types and return `CAPTION` for them.

## 0.11.1

### Patch Changes

- Dependency refresh, with no change to any tool, schema or instruction. The lockfile moves the MCP SDK's transitive dependencies to patched versions (fast-uri 3.1.8, ip-address 10.7.3, hono 4.13.13, @hono/node-server 1.19.17, qs 6.16.0, body-parser 2.3.0), so the `.mcpb` bundle, which is built from the lockfile, ships them. Fresh npm installs already resolve these within the existing version ranges. The js-yaml dev dependency moves to 4.3.2.

## 0.11.0

### Minor Changes

- `list_posts` gains a `socialMediaIds` filter: only posts on these accounts (ids from `list_accounts`, max 100), AND-ed with the other filters. A new `delete_posts` tool deletes up to 100 posts in one call and returns `{ deletedIds, notFoundIds }`, where `notFoundIds` are the ids that don't exist in the workspace. Like `delete_post`, it removes posts from PostFast only, never from the social platform, and on the remote binding it waits for the user's yes. The server instructions' paragraph on deleting covers both tools. `delete_posts` is registered after the confirm tools, so the existing tools on every surface keep their positions. Its `BackendPort.deletePosts()` method is optional: a host whose adapter does not implement it yet skips the tool, with a log line, and keeps deploying. The stdio adapter calls `POST /social-posts/bulk-delete`, and its error for an HTTP 429 now ends with the API's `Retry-After` delay ("Retry after 37s.").

## 0.10.1

### Patch Changes

- cf4b48d: `generate_connect_link`: the `redirectUrl` description now says the return URL also carries `accountIds` (comma-separated) after a Facebook or LinkedIn page step, and that for Facebook `accountId` is the first chosen Page.

## 0.10.0

### Minor Changes

- Calendar app: a workspace switcher, a searchable account filter, and a reload when you come back. The calendar payload gains `workspaces`: the connection's workspaces, personal first, then by name, with the one on screen always included. It loads alongside the calendar, is given up after 5 seconds, and is empty when unavailable, so it never blocks or breaks the calendar. The view names the workspace in the messages it sends to the conversation (New post, Review in chat), so posts are made in the workspace on screen, and the "Connect an account" link carries it too. Coming back to a calendar more than a minute old reloads it. No tool definitions change.

## 0.9.0

### Minor Changes

- Adds an opt-in calendar app for remote hosts (`BuildToolsOptions.app`): a view (an MCP App, one self-contained HTML file) with posts from the last 2 days through the next 14 and undated drafts, opened by two new entrypoint tools (`open_postfast`, `postfast_tab`), plus `get_calendar_post` (a post in full: text, first comment, every media item) and `record_app_action` (the view's analytics). All four are hidden from the model and appear only when the host passes `app`; without it every surface, stdio included, is unchanged. The view never approves, publishes or deletes: those actions go back to the conversation.
- The remote binding now has a single surface: every post is created held for approval and publishes only through `approve_posts`, and comment replies, private replies and deletions go through `prepare_inbox_action` and `confirm_inbox_action`, each after the user's yes. The ungated remote descriptions, input schemas, annotations and server instructions are removed, and `reply_to_inbox_item` and `send_inbox_private_reply` are stdio-only. Hosts pass `confirmGate` to enable the two confirm tools; without it they are left out and a log line says so. `instructionsFor()` ignores its former `gated` option. `ToolDef` renames `gatedAnnotations` to `remoteAnnotations` and `gatedOnly` to `needsConfirmSecret`, and drops `hiddenWhenGated`. For a host that passed `confirmGate`, this change alone leaves the remote output unchanged; the wording changes are listed under Patch Changes. The stdio surface is unchanged.

### Patch Changes

- The `.mcpb` bundle no longer includes the MCP Registry publisher binary that the release job downloads into the checkout before packing, which cuts the download from about 9.7 MB to about 2.4 MB. The view's HTML entry file stays out of the bundle as well.
- Remote binding: four more tools wait for the user. `delete_post` (and the server instructions' paragraph on it) shows which post and deletes only after the user says yes. `approve_posts` no longer approves a post more than 2 hours past its time; it tells the user and re-creates the post only if they agree. `generate_connect_link` emails the link only when the user asks and gives the address, and its `sendEmail` field says so too. `set_inbox_item_state` hides or unhides a comment only when the user asks. The stdio surface is unchanged.
- Remote binding: `upload_media` now tells the model to pass a file the user attached or generated in the conversation as `file` when the app passes files to tools, then base64 bytes, and to ask for a public link only when it can do neither. Apps that attach files to tool calls no longer fall back to asking the user for a link.

## 0.8.3

### Patch Changes

- Bluesky posts can carry up to 10 images (was 4), or 1 video, never both. The server instructions and the directory plugin's platform rules state the new limit.

## 0.8.2

### Patch Changes

- Media wording now matches the backend's validation, on both bindings:

  - `create_posts` no longer lists Google Business Profile among the platforms that require media. TikTok, Instagram, YouTube and Pinterest still do, drafts included. Google Business Profile accepts text-only posts, or one image and no video, and the server instructions' Google Business Profile line says the same.
  - The server instructions gave Instagram and Threads "up to 10 images + 10 videos" and Telegram "10 images + 3 videos". A post carries at most 10 media items, so they now read "up to 10 media items, images and videos mixed" and "up to 10 media items, at most 3 of them videos". `create_posts` states the 10-item cap too.
  - The social-media-post skill's Google Business Profile media line now says media is optional, at most one image and no video.

  Wording only: fields, limits, validation and errors are unchanged. A new test checks that `create_posts` and the instructions name the same media-required platforms on every surface, and that no stated count exceeds 10 items per post.

- The repository is now also a Cursor plugin. `.cursor-plugin/plugin.json` packages the stdio server, pinned to this release like the Claude Code plugin, together with the two skills. It declares `POSTFAST_API_KEY` as a plugin variable, which Cursor asks for at install, and it carries a logo (`assets/logo.png`). `npm run version` stamps its version and launcher pin along with the other manifests. The README gains an "Install in Cursor" section. The MCP server and its tools are unchanged, and the new files stay out of the npm package and the `.mcpb`.

## 0.8.1

### Patch Changes

- The `threadsTopicTag` description now says that the topic takes precedence over a #hashtag in the post content, which then stays plain text; this was checked on live Threads posts. The README and the social-media-post skill match. Wording only: the field, its limits and its errors are unchanged, on both bindings.

## 0.8.0

### Minor Changes

- Threads topic on `create_posts`, and post settings in `list_posts` results.

  `controls.threadsTopicTag` (optional string, 1-50 characters) sets a Threads post's topic: one topic, not a list, with no `.` or `&`. Only Threads posts use it; other platforms ignore it. Like every key in `controls` it applies to every post in the call, so Threads posts with different topics go in separate calls, and the `create_posts` description now says so. On a Threads post, a topic that breaks these rules is rejected with HTTP 400 `threadsTopicTag.invalid`. The schema checks only the length; the character rule stays with the backend.

  The `list_posts` description now covers the `controls` object on each returned post: `threadsTopicTag`, `instagramPublishType`, `facebookContentType`, `tiktokIsDraft` and `youtubePrivacy`, each null when unset. Only the field for the post's own platform is meaningful, because posts created through the API store every platform's defaults. The exported types follow: `PostControls` gains `threadsTopicTag`, and `SocialPost` gains `controls` (`ReadablePostControls`). The README and the social-media-post skill match. Both bindings.

## 0.7.2

### Patch Changes

- Claude Code plugin: pass POSTFAST_API_KEY through from the environment, pin the MCP launcher to this release; fix the plugin install docs.

  The plugin manifest set `POSTFAST_API_KEY` to an empty string, which replaced a key exported in the shell or set under `env` in `~/.claude/settings.json`, so the server exited at startup. It now passes `${POSTFAST_API_KEY}` through, and its description says where to generate the key.

  The plugin's MCP launcher is pinned to this release (`npx -y postfast-mcp@0.7.2`) instead of whatever the registry serves at session start, and `npm run version` keeps the pin in step with package.json. The repository root no longer carries a `.mcp.json`: it launched the published package with a placeholder key, and a plugin installed from the repository copied it along.

  The README's Claude Code section installs the plugin from this repository's marketplace, puts the key in `~/.claude/settings.json` (a user-level `settings.local.json` is not read), and replaces the `~/.claude/.mcp.json` path, which Claude Code does not read, with `claude mcp add --scope user`. The MCP server and its tools are unchanged.

## 0.7.1

### Patch Changes

- Confirm gate wording: prepare_inbox_action, confirm_inbox_action, approve_posts and the gated server instructions now tell the model to show the user what will happen and wait for a yes in the conversation before confirming or approving, even when the request already included the text. Gated surface only; the default output is unchanged.

## 0.7.0

### Minor Changes

- Opt-in confirmGate for the remote binding: posts held for approval, comment replies, private replies and deletions via prepare_inbox_action and confirm_inbox_action, and client-agnostic upload copy. Default output is unchanged.

## 0.6.2

### Patch Changes

- TikTok sound selection now covers video posts. `tiktokMusicSoundId` and `list_tiktok_sounds` describe sounds for photo, carousel and video posts, and say how a video is mixed: the track plays at 50% volume over the video's original audio at 50%, the TikTok app's defaults, with no volume or trim controls. `tiktokAutoAddMusic` gains a description: TikTok adds a recommended sound on photo/carousel posts only, the field is ignored on videos, and it is mutually exclusive with `tiktokMusicSoundId`. `coverImageKey` now lists TikTok videos among the video posts that take a custom cover. The README and the social-media-post skill match.

  The TikTok `firstComment` note is plain "TikTok" again: the connection-type qualifier that came back in 0.5.2 is removed from the `firstComment` description, the server instructions and the social-media-post skill, as in 0.4.1.

  Wording only: field names, types, limits and errors are unchanged, on both bindings.

## 0.6.1

### Patch Changes

- Every tool now carries its display name in `annotations.title` as well as the top-level `title`. Both fields are filled from the single `title` authored on the tool definition, so they cannot drift. Nothing else about the surface changes: descriptions, input schemas and all four behaviour hints are byte-identical to the previous release.

  The top-level `title` has been present since the catalog was extracted, and per the spec it is what a client should display first — so this is not a fix to what well-behaved clients show. It matters for consumers that read only the annotation: the MCP `ToolAnnotations` object has carried an optional `title` since it was introduced, and directory validators check for it there, reporting a tool as missing a title when the field is absent even though the top-level one is set. Filling both satisfies readers of either field.

  The catalog's `ToolAnnotations` type still declares only the four hints, so a title cannot be authored twice; the resolved shape emitted by `buildTools()` is typed separately as `ResolvedToolAnnotations`, which includes it.

## 0.6.0

### Minor Changes

- 6bd80b4: `generate_connect_link` gains the three optional fields the backend now accepts, so a connect link can be scoped and can return the user to your own app: `platforms` (restrict the link to specific platforms — enforced server-side on every path the link can reach, so a scoped link cannot connect anything else), `redirectUrl` (where the connect page offers to send the user once connecting finishes; https, with http allowed only on loopback) and `externalId` (your own reference, echoed back unchanged, max 128 chars). On success the user returns with `status`, `platform`, `accountId` and `externalId` on the query string — `accountId` is the same `id` `list_accounts` returns, so it is the completion signal. The schema keeps only the max-lengths; the URL-scheme and charset rules stay with the backend, which rejects violations with a clear 400 rather than being restated here where they could drift. The tool description now mentions the capability, since that is the only place a model can discover it. The stdio adapter sends the new keys (its request body is an explicit whitelist, so they were being dropped).

## 0.5.3

### Patch Changes

- Remove outputSchema from every tool. The MCP SDK renders zod output schemas as JSON Schema draft-07 (its converter is never given a dialect target), and clients whose validator accepts only the 2020-12 dialect reject a tool carrying such a schema at list time — before any call, on both bindings. outputSchema is optional in MCP and tool results are unchanged: the JSON text block and structuredContent stay exactly as they were (without a declared schema, structuredContent is never validated or stripped). The parity gate now fails if outputSchema ever reappears.

## 0.5.2

### Patch Changes

- Descriptions only — remove claims we cannot serve today. No code, annotation or
  schema changes.

  LinkedIn inbox is still in LinkedIn app review, so 0.5.1's affirmative LinkedIn
  support claims were wrong. Removed from `list_inbox_conversations`, the inbox
  file header, the server instructions, the README and the social-inbox skill;
  the LinkedIn 1,250-character reply cap is gone from `reply_to_inbox_item`, and
  `set_inbox_item_state` no longer mentions LinkedIn hide support. Coverage is
  TikTok, Instagram, Facebook Pages and Threads. The `inboxCapable` deferral
  stays, so LinkedIn starts working on its own when review clears — no release
  needed.

  Also corrected, found while sweeping every description for claims the backend
  does not actually enforce:

  - `get_inbox_conversation` no longer promises a `postPreview` thumbnail. The
    remote host stopped forwarding the presigned media URL in 0.5.1;
    `list_inbox_conversations` was updated then and this one was missed.
  - TikTok `firstComment` cap is 1,200, not 150 (the same 2026-08-07 raise as the
    inbox reply cap), and the real gate is a TikTok Business API connection.
  - Google Business Profile does not require media. It rejects video and more
    than one image, but a text-only GBP post is valid; the instructions listed it
    as media-required, which would make a model demand an image it does not need.
  - Facebook and LinkedIn reject mixed image+video posts, so their limit reads
    "10 images OR 1 video (no mixing)" rather than "+", which matched the wording
    used for the platforms that do allow mixing.

## 0.5.1

### Patch Changes

- Correct ten tool annotations so every hint matches real behaviour, and fix the
  descriptions that had drifted from the backend.

  Annotations (derived from the gateway/backend code paths, not from tool names):

  - `destructiveHint` false -> true on `create_posts`, `approve_posts`,
    `generate_connect_link`, `reply_to_inbox_item`, `send_inbox_private_reply` —
    each can cause something that cannot be undone through the PostFast API
    (a public post, a sent email, a public comment on a platform with no delete
    verb, a direct message with no unsend).
  - `openWorldHint` true -> false on `delete_post`, `get_post_analytics`,
    `list_pinterest_boards`, `list_youtube_playlists`, `list_gbp_locations` —
    these read or write data PostFast already stores and make no live platform
    call.

  The rule, applied uniformly: `openWorldHint` is true when a tool calls an
  external platform live or causes content to be published/sent outside PostFast;
  `destructiveHint` is true wherever the action cannot be undone through our API.

  Descriptions:

  - `delete_post` now states that it removes the post from PostFast and does NOT
    delete an already-published post from the platform.
  - Inbox reply caps corrected (TikTok is 1,200, not 150) and LinkedIn added.
  - Inbox coverage now names LinkedIn and defers to each account's `inboxCapable`
    flag instead of asserting a fixed platform list.
  - `set_inbox_item_state` now states that HIDE/UNHIDE are unsupported on
    LinkedIn and DELETE is unsupported on Threads.
  - `list_inbox_conversations` no longer advertises a `postPreview` thumbnail: the
    remote host stops returning the presigned media URL.

## 0.5.0

### Minor Changes

- AI-content disclosure controls on `create_posts`: `instagramIsAiGenerated` (adds Instagram's "AI info" label — images, reels, stories and carousels; labels the whole carousel, not individual slides) and `youtubeContainsSyntheticMedia` (altered/synthetic content disclosure, sent to YouTube only when true). Both are optional booleans on the top-level `controls` object, default false, set at creation only — neither can be changed after publishing. The backend has accepted both since social-schedule-service 3353104; they were simply undiscoverable without a description.

  `tiktokIsAigc`'s description now cross-references the other two and says it covers photo posts as well as videos (it always did). The exported `PostControls` type also picks up `tiktokMusicSoundId`/`tiktokMusicSoundName`, which the 0.4.0 sound-selection release added to the schema but not the type.

  Also describes `instagramTrialReelStrategy` (MANUAL | SS_PERFORMANCE) — publishes a trial reel, visible only to non-followers until it graduates, either by hand in the Instagram app or automatically on performance. The description carries both create-time guards so a model doesn't burn a batch on them: it requires `instagramPublishType: REEL` (`instagram.trialReelOnlyForReels`) and rejects `instagramCollaborators` (`instagram.trialReelNoCollaborators`). Backend-accepted since the trial-reel migration; likewise undiscoverable until now.

## 0.4.2

### Patch Changes

- Mention `postPreview` in the `list_inbox_conversations` and `get_inbox_conversation` descriptions — one clause each: it carries the post's caption and thumbnail and, when available, its public permalink, so a model can link the user straight to the post on the platform (permalink is null on Instagram for now). The backend has been returning the field all along; descriptions are how models learn to use it. Docs-only — parity holds at 24 tools with names, order, and inputSchemas byte-identical, and server instructions unchanged.

## 0.4.1

### Patch Changes

- Client-language sweep: TikTok is just "TikTok" — removed every "Business connections"/"Business API"/"Business accounts" qualifier from tool descriptions, server instructions, README, manifest, and skills (sounds, inbox coverage, firstComment). The literal `tiktokMusic.requiresBusinessApi` error code stays documented as the reconnect signal.

## 0.4.0

### Minor Changes

- TikTok sound selection: new `list_tiktok_sounds` tool (trending pre-cleared Commercial Music Library tracks for connected TikTok accounts, with genre/country/date-range filters) and two `create_posts` controls — `tiktokMusicSoundId` (mutually exclusive with `tiktokAutoAddMusic`, not applied to drafts) and `tiktokMusicSoundName` (composer display label). The tool carries a `portMethod`, so hosts on an older adapter skip it cleanly until they implement `listTikTokSounds`.

## 0.3.1

### Patch Changes

- Docs and hints for the inbox wave — no schema changes: server instructions (both bindings) gain a Social Inbox section (read flow, server-computed reply capability, comments-only framing), the README tool table covers all 23 tools, manifest.json lists the full tool set, and a `social-inbox` skill ships alongside the posting skill.

## 0.3.0

### Minor Changes

- a3bd898: Add the 10 social-inbox tools to the catalog (comments on TikTok / Instagram / Facebook Pages / Threads posts): list/get conversations, list items, unread count, public reply, Instagram private reply, hide/unhide/delete moderation, mark-read, status triage, and assignment — all `binding: 'both'`, with descriptions steering models to the server-computed reply capability (canReply / maxReplyLength / windowState / disabledReason). The stdio bin implements them over `/social-inbox/*`. The 10 new `BackendPort` methods are optional and the registrar skips (with a log) any tool whose port method is absent, so hosts on an older adapter deploy cleanly and pick the tools up when their adapter catches up. The release workflow now notifies social-schedule-mcp (`catalog-release` repository_dispatch) after a successful publish.

## 0.2.0

### Minor Changes

- aa9b489: Extract the shared tool catalog to `postfast-mcp/core`: every tool is now authored once in `src/core` (zod schema, description, title, annotations, outputSchema, binding) and consumed by the stdio bin via a `BackendPort` REST adapter. The stdio surface is additive — all 13 tools gain title/annotations/outputSchema, initialize gains server instructions, and tool results gain structuredContent — plus sentence-level description upgrades ported from the richer remote twin. The bin entry moved to `dist/stdio/index.js`, zod is now a declared dependency, and releases run through changesets (trusted publishing to npm + MCP Registry + MCPB GitHub Release).
