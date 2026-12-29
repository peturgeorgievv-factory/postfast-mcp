# PostFast MCP Server

MCP server for the [PostFast](https://postfa.st) API: schedule and publish posts on Instagram, TikTok, YouTube, LinkedIn, Facebook, X (Twitter), Pinterest, Threads, Bluesky, Telegram and Google Business Profile from Claude, ChatGPT, Cursor, VS Code, Gemini CLI and other MCP clients.

PostFast's packages on npm are `postfast`, `postfast-mcp`, `dsh-postfast`, `n8n-nodes-postfast` and `strapi-plugin-postfast`.

## Networks

One server covers all eleven networks. Each page says what the tools do on that network, its limits, and how to ask for a post:

| Network | What the server does there |
|---------|----------------------------|
| [Instagram MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/instagram-mcp.md) | Feed posts, carousels, Reels, Stories and trial reels; comments, with private replies |
| [TikTok MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/tiktok-mcp.md) | Videos and photo posts, drafts to the TikTok inbox, licensed sounds; comments |
| [YouTube MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/youtube-mcp.md) | Shorts and videos with title, privacy, playlist, thumbnail, language and captions |
| [LinkedIn MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/linkedin-mcp.md) | Profile and company page posts with images, a video, or a PDF, Word or PowerPoint document |
| [Facebook MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/facebook-mcp.md) | Page posts, link carousels, Reels and Stories; comments |
| [X (Twitter) MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/x-twitter-mcp.md) | Posts with up to 4 images or a video, a reply under each, reposts |
| [Pinterest MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/pinterest-mcp.md) | Image and video pins on the board you pick, with a destination link |
| [Threads MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/threads-mcp.md) | Text, image, video and carousel posts with a topic; replies |
| [Bluesky MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/bluesky-mcp.md) | Text posts with up to 10 images or a video |
| [Telegram MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/telegram-mcp.md) | Channel and group posts with up to 10 photos and videos |
| [Google Business Profile MCP server](https://github.com/peturgeorgievv-factory/postfast-mcp/blob/main/docs/google-business-profile-mcp.md) | Updates, events and offers per location, with a button |

## Hosted connector (no install)

Prefer not to run anything locally? Connect to the hosted endpoint and authenticate with OAuth — no npx, no API key to manage:

```
https://mcp.postfa.st/mcp
```

Add it as a remote/streamable-HTTP MCP server in any client that supports OAuth (e.g. ChatGPT, Claude). You'll be prompted to sign in to PostFast and authorize access on first use. PostFast is listed in [Claude's connector directory](https://claude.ai/directory/postfast) and in the [ChatGPT plugin directory](https://chatgpt.com/plugins/plugin_asdk_app_6a5cb08939488191b11c6c5648be95b9), so in those apps you can add it from the directory instead of pasting the address.

A client that can't sign in with OAuth but lets you set a request header can send your workspace API key instead: `Authorization: Bearer <your API key>`, or the key alone in a `pf-api-key` header. The connection then works in that key's workspace, and new posts still wait for your approval.

Want to run the server yourself instead? Use the npx + API-key setup in **Quick Start** below.

## Quick Start

### 1. Get your API key

Log in to [PostFast](https://app.postfa.st/dashboard), go to **API** in the sidebar, and generate a key.

### 2. Install

The server runs on Node.js 20 or later. Choose your preferred method:

#### Claude Desktop (recommended)

Download the extension from the [Claude Desktop extension directory](https://claude.ai/extensions) or install manually:

1. Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "postfast": {
      "command": "npx",
      "args": ["-y", "postfast-mcp"],
      "env": {
        "POSTFAST_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

2. Restart Claude Desktop.

#### Claude Code

**Via plugin:**

If you already added PostFast by hand, remove that entry before installing the plugin, or Claude Code shows two sets of PostFast tools.

```shell
/plugin marketplace add peturgeorgievv-factory/postfast-mcp
/plugin install postfast@postfast-mcp
```

After installing, set your API key — pick one of these:

```bash
# Option A: Add to your shell profile (~/.zshrc or ~/.bashrc)
export POSTFAST_API_KEY="your-api-key-here"

# Option B: Add to ~/.claude/settings.json
# { "env": { "POSTFAST_API_KEY": "your-api-key-here" } }
```

Then restart Claude Code.

**Via manual config:**

Add to your project's `.mcp.json`:

```json
{
  "mcpServers": {
    "postfast": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "postfast-mcp"],
      "env": {
        "POSTFAST_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

Or add it for every project:

```bash
claude mcp add --scope user postfast --env POSTFAST_API_KEY=your-api-key-here -- npx -y postfast-mcp
```

#### Cursor

This repository is also a Cursor plugin: the PostFast MCP server together with its two skills, for scheduling posts and for the comments inbox.

To install it, open **Customize** in Cursor, search the marketplace for **PostFast**, select **Install**, and paste your API key when Cursor asks for it. Cursor starts the server with that key, so there is nothing else to configure. If PostFast doesn't show up in the marketplace yet, add the server by hand with the config below.

#### Gemini CLI

This repository is also a Gemini CLI extension: the PostFast MCP server together with its two skills, for scheduling posts and for the comments inbox.

```bash
gemini extensions install https://github.com/peturgeorgievv-factory/postfast-mcp
```

Gemini CLI asks for your API key during the install and keeps it in your system keychain. To set or change the key later, run `gemini extensions config postfast POSTFAST_API_KEY`. Restart Gemini CLI afterwards.

#### Kiro

This repository is also a Kiro power: the PostFast MCP server together with its two skills, for scheduling posts and for the comments inbox.

In Kiro, open the Powers panel, choose **Add Custom Power**, then **Import power from a repository URL**, and enter `https://github.com/peturgeorgievv-factory/postfast-mcp`. In Kiro CLI, clone this repository and run `kiro-cli powers install <path to the clone>`.

The power reads your API key from the `POSTFAST_API_KEY` environment variable: add `export POSTFAST_API_KEY=your-api-key-here` to your shell profile (`~/.zshrc` or `~/.bashrc`) and restart Kiro. If Kiro asks you to approve the variable, approve it.

#### Cursor / VS Code / Windsurf / Other MCP clients

Add to your MCP config (`.mcp.json`, `mcp.json`, or the tool's settings UI):

```json
{
  "mcpServers": {
    "postfast": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "postfast-mcp"],
      "env": {
        "POSTFAST_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### 3. Use it

Ask your AI assistant things like:

- "List my connected social accounts"
- "Schedule a post to Instagram for tomorrow at 9am"
- "Show me all scheduled posts for this week"
- "Move tomorrow's Instagram post to 10am and fix the typo in its caption"
- "Upload this image and create a LinkedIn post with it"
- "Create a Facebook reel with this video"
- "Show me analytics for my Instagram posts this month"

## Available Tools

| Tool | Description |
|------|-------------|
| `list_accounts` | List connected social media accounts (each with `connectionStatus` — `CONNECTED`/`DISABLED` — `disabledReason`, `followerCount`/`followerCountUpdatedAt`, and `inboxCapable`) |
| `list_posts` | List posts with filters (specific IDs, accounts, platform, status, date range); each post carries its `platform` and its key settings in `controls` (Threads topic, Instagram/Facebook format, TikTok draft flag, YouTube privacy) |
| `create_posts` | Create and schedule posts (batch, up to 15) |
| `update_post` | Edit or reschedule a draft, scheduled or failed post: only the fields you send change (`null` keeps a value, an empty value removes it), a new `scheduledAt` schedules a draft or retries a failed post, and an approved post goes out with the edit at its time |
| `delete_post` | Delete a post from PostFast by ID (does not remove an already-published post from the platform) |
| `delete_posts` | Delete up to 100 posts from PostFast in one call; returns `deletedIds` and `notFoundIds` (does not remove already-published posts from the platform) |
| `upload_media` | Upload a local file and get a media key (handles the full flow) |
| `get_upload_urls` | Get signed URLs to upload media files |
| `list_pinterest_boards` | Get Pinterest boards for an account |
| `list_youtube_playlists` | Get YouTube playlists for an account |
| `list_gbp_locations` | Get Google Business Profile locations for an account |
| `search_places` | Find a place to tag posts (the `id` works for both `facebookPlaceId` and `instagramLocationId`) |
| `generate_connect_link` | Generate a link for clients to connect accounts — optionally scoped to specific platforms, with a `redirectUrl` the user returns to (carrying `status`, `platform`, `accountId` and your own `externalId`, plus `accountIds` after the step where the user picks, on Facebook, Instagram and LinkedIn, `needsBoard` or `needsLocation` when a Pinterest board or Google Business Profile location is still missing, and `message` on `status=error`); `skipConnectPage` sends a one-platform link your own product opens straight to the platform's login, without the PostFast connect page (LinkedIn, Bluesky and Telegram links still show it, and an Instagram link first explains its sign-in) |
| `get_post_analytics` | Fetch published posts with performance metrics — Instagram, Facebook, TikTok, Threads, YouTube, LinkedIn (company pages), Pinterest (Business accounts) |
| `get_follower_history` | Daily follower-count history for an account (current count + `delta` over a date range) — Facebook Pages, Instagram, YouTube, Pinterest, Threads, Bluesky, Telegram, LinkedIn (company pages), TikTok |
| `list_tiktok_sounds` | Trending pre-cleared Commercial Music Library tracks for a TikTok account (attach via `controls.tiktokMusicSoundId`) |
| `list_instagram_audio` | Music and creators' original sounds for Instagram Reels, trending or by title and artist (attach via `controls.instagramAudioId`) |

### Social Inbox (comments)

Comments on your posts — TikTok, Instagram, Facebook Pages, and Threads — in one inbox (an account's `inboxCapable` flag says what is live today). Comments only (no direct messages), from connect onward (no history backfill). Reply capability is always server-computed per conversation (`canReply`, `maxReplyLength`, `windowState`, `disabledReason`) — render from those fields, never platform assumptions.

| Tool | Description |
|------|-------------|
| `list_inbox_conversations` | List comment conversations (filters: platforms, accounts, statuses, unread-only, assignee) |
| `get_inbox_conversation` | Fetch one conversation with its reply-capability fields |
| `list_inbox_items` | List a conversation's comments and replies (with `state` and, on Instagram, `canPrivateReply`) |
| `get_inbox_unread_count` | Total unread comment count across the workspace |
| `reply_to_inbox_item` | Reply publicly under a specific comment |
| `send_inbox_private_reply` | Instagram only: one private reply per comment, within 7 days |
| `set_inbox_item_state` | HIDE / UNHIDE / DELETE a comment on the platform (DELETE cannot be undone) |
| `mark_inbox_conversation_read` | Zero a conversation's unread count |
| `set_inbox_conversation_status` | Triage: OPEN / SNOOZED / CLOSED |
| `assign_inbox_conversation` | Assign a conversation to a workspace member (or unassign) |

### Webhooks

PostFast can send a signed JSON event to your own HTTPS endpoint when a post publishes or fails for good, or when an account connects, reconnects or disconnects. Deliveries follow the [Standard Webhooks](https://www.standardwebhooks.com) spec (`webhook-id`, `webhook-timestamp` and `webhook-signature` headers), so any Standard Webhooks library verifies them. On the hosted connector, only workspace admins can use these tools.

| Tool | Description |
|------|-------------|
| `list_webhook_endpoints` | List the workspace's endpoints, turned-off ones included (`active`, `disabledReason`, last success and failure) |
| `get_webhook_endpoint` | Fetch one endpoint |
| `create_webhook_endpoint` | Register an HTTPS URL for some or all of `post.published`, `post.failed`, `account.connected` and `account.disconnected`; the answer carries the signing secret, which is never shown again |
| `update_webhook_endpoint` | Change an endpoint's URL, events or description, or turn it off and back on |
| `delete_webhook_endpoint` | Delete an endpoint together with its delivery log |
| `test_webhook_endpoint` | Send a test event, or a sample of one event type, and see how your receiver answered |
| `list_webhook_deliveries` | An endpoint's delivery log for the last 30 days: each attempt's status code, and the payload as sent |

Store the secret in your receiver as soon as the endpoint is created. An endpoint receives every event of its types from the whole workspace; to follow one account, filter on `data.post.socialMediaId` or `data.account.id`. A workspace can have 5 active endpoints.

## Supported Platforms

Facebook, Instagram, X (Twitter), TikTok, LinkedIn, YouTube, Bluesky, Threads, Pinterest, Telegram, Google Business Profile. Each has its own page under [Networks](#networks).

## Platform-Specific Controls

When creating posts, you can pass platform-specific settings via the `controls` parameter:

| Platform | Controls |
|----------|----------|
| **X (Twitter)** | `xRetweetUrl` |
| **Instagram** | `instagramPublishType` (TIMELINE/STORY/REEL), `instagramTrialReelStrategy` (MANUAL/SS_PERFORMANCE — trial reel shown to non-followers; Reels only, no collaborators), `instagramPostToGrid`, `instagramCollaborators`, `instagramLocationId`/`instagramLocationName` (geotag from `search_places`), `instagramIsAiGenerated` (adds the "AI info" label; set at creation only), `instagramAudioId`/`instagramAudioLabel` (music on a Reel, from `list_instagram_audio`; a single video as REEL or TIMELINE only, and any other Instagram post in the call gets the whole call refused), `instagramAudioVolume`/`instagramVideoVolume` (the music and the video's own sound, 1-100, default 100) |
| **Facebook** | `facebookContentType` (POST/REEL/STORY), `facebookCarouselMainLink`, `facebookCarouselShowEndCard`, `facebookReelsCollaborators`, `facebookTargetCountries` (ISO alpha-2, max 25), `facebookPlaceId`/`facebookPlaceName` (geotag from `search_places`), `facebookIsAiGenerated` (adds the "AI content" label; Reels and video Stories only, rejected on any other Facebook post; set at creation only) |
| **TikTok** | `tiktokTitle` (photo posts, max 90 chars), `tiktokMusicSoundId`/`tiktokMusicSoundName` (Commercial Music Library sound from `list_tiktok_sounds`; photo, carousel and video posts — on video it plays at 50% volume over the original audio at 50%; exclusive with `tiktokAutoAddMusic`), `tiktokIsDraft` (finished in the TikTok app; TikTok drops a video draft's caption, hashtags and post settings), `tiktokAllowComments`, `tiktokAllowDuet`, `tiktokAllowStitch`, `tiktokBrandOrganic`, `tiktokBrandContent`, `tiktokAutoAddMusic` (photo/carousel posts), `tiktokIsAigc`, `tiktokPrivacy` (deprecated — don't rely on it to choose who sees a post; send a draft to post privately) |
| **YouTube** | `youtubeTitle`, `youtubePrivacy` (PUBLIC/PRIVATE/UNLISTED), `youtubeTags`, `youtubeCategoryId`, `youtubeIsShort`, `youtubeMadeForKids`, `youtubeContainsSyntheticMedia` (altered/synthetic content disclosure; set at creation only), `youtubePlaylistId`, `youtubeThumbnailKey`, `youtubeLanguage` (BCP-47 code such as `en-GB` or `pt-BR`; sets the video language and the title and description language), `youtubeCaptionKey` (an uploaded `.srt`/`.vtt` file, added as the video's caption track in `youtubeLanguage`, which it requires) |
| **Pinterest** | `pinterestBoardId` (required), `pinterestLink` |
| **LinkedIn** | `linkedinAttachmentKey` (an uploaded PDF, Word or PowerPoint file, max 60MB, shown in the post as pages to swipe through; not with images or video on the same post), `linkedinAttachmentTitle` (the document's title; "Document" if omitted) |
| **Threads** | `threadsTopicTag` (the post's topic: one topic, not a list; 1-50 chars, no `.` or `&`; takes precedence over a #hashtag in the content, which then stays plain text. Like every control it applies to every post in the call, so use separate calls for different topics) |
| **Google Business Profile** | `gbpLocationId` (required), `gbpTopicType` (STANDARD/EVENT/OFFER), `gbpCallToActionType`, `gbpCallToActionUrl`, `gbpEventTitle`, `gbpEventStartDate`, `gbpEventEndDate`, `gbpOfferCouponCode`, `gbpOfferRedeemUrl`, `gbpOfferTerms` |

## Media Upload

The `upload_media` tool handles the full flow in a single call:

1. Detects content type from file extension
2. Gets a signed upload URL from PostFast
3. Uploads the file
4. Returns a `key` and `type` ready to use in `create_posts`

Supported formats: JPEG, PNG, GIF, WebP, MP4, WebM, MOV, plus SRT and VTT caption files for YouTube and PDF, DOC, DOCX, PPT and PPTX documents for LinkedIn. A caption file comes back with type `CAPTION`: pass its key as `controls.youtubeCaptionKey`, never in `mediaItems`. A document comes back with type `DOCUMENT`: pass its key as `controls.linkedinAttachmentKey`, never in `mediaItems`.

You can also use `get_upload_urls` directly if you need more control over the upload process.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `POSTFAST_API_KEY` | Yes | Your workspace API key |
| `POSTFAST_API_URL` | No | API base URL (default: `https://api.postfa.st`) |

## Testing

Verify everything works with the MCP Inspector:

```bash
POSTFAST_API_KEY=your-key npx @modelcontextprotocol/inspector npx postfast-mcp
```

## Official packages

| Where | Name |
|-------|------|
| npm | [`postfast-mcp`](https://www.npmjs.com/package/postfast-mcp), and [`postfast`](https://www.npmjs.com/package/postfast), which runs the same server at the same version: `npx -y postfast` |
| DeepSeek Harness plugin | [`dsh-postfast`](https://github.com/peturgeorgievv-factory/postfast-mcp/tree/main/packages/dsh-postfast) on npm: the hosted server and PostFast's skills |
| MCP Registry | `st.postfa/postfast` (up to 0.15.3: `io.github.peturgeorgievv-factory/postfast-mcp`, now deprecated) |
| Hosted MCP server | `https://mcp.postfa.st/mcp` |
| Gemini CLI extension | `postfast`, installed from this repository |

## API Docs

Full REST API documentation: [postfa.st/docs](https://postfa.st/docs)

## Development

```bash
npm install
npm run build
node dist/stdio/index.js
```

Tools are authored once in `src/core` (the catalog — schemas, descriptions,
annotations, per-binding availability) and exposed to consumers as
`postfast-mcp/core`; `src/stdio` binds the catalog to the public REST API.
`packages/postfast` is the `postfast` package: a bin that starts this server,
pinned to the same version. `packages/dsh-postfast` is the DeepSeek Harness
plugin and `plugins/hermes` the Hermes Agent plugin, both for the hosted server.
Releases: PRs add a `.changeset/*.md`; `npm run version` folds them into the
bump + changelog, and pushing the `vX.Y.Z` tag publishes `postfast-mcp` and
`postfast` to npm (OIDC trusted publishing, no npm token), the MCPB release,
and the MCP Registry entry (signed in with the key in postfa.st's DNS).

## Badges

[![peturgeorgievv-factory/postfast-mcp MCP server](https://glama.ai/mcp/servers/peturgeorgievv-factory/postfast-mcp/badges/score.svg)](https://glama.ai/mcp/servers/peturgeorgievv-factory/postfast-mcp)

## License

MIT
