# Pinterest MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish Pinterest pins: image pins, multi-image pins of up to 5 images, and video pins, each on the board you pick and with the link it leads to. It posts to the Pinterest accounts you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your Pinterest account connected, and at least one board on it: a pin can't be scheduled without a board. One server covers all eleven networks PostFast posts to.

- **Hosted, with OAuth:** add `https://mcp.postfa.st/mcp` as a remote MCP server and sign in to PostFast when your client asks. PostFast is listed in [Claude's connector directory](https://claude.ai/directory/postfast) and in the [ChatGPT plugin directory](https://chatgpt.com/plugins/plugin_asdk_app_6a5cb08939488191b11c6c5648be95b9), so there you can add it without pasting the address. Every post waits for your approval, in the chat or in PostFast: the assistant shows you what will go out, where and when, and approves it (`approve_posts`) only after you say yes.
- **Local, with an API key:** run `npx -y postfast-mcp` with `POSTFAST_API_KEY` set to a workspace API key (in PostFast, open **API** in the sidebar and click **Generate API Key**). Posts created this way publish at their scheduled time; to hold one for review, create it with `approvalStatus` `PENDING_APPROVAL`.

```json
{
  "mcpServers": {
    "postfast": {
      "command": "npx",
      "args": ["-y", "postfast-mcp"],
      "env": { "POSTFAST_API_KEY": "your-api-key-here" }
    }
  }
}
```

Setup for Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI and Kiro is in the [README](../README.md#quick-start). On the hosted server, give images and videos as public links; ChatGPT can also pass a file you attach. With the npm package, give a file on your computer.

## What it can do on Pinterest

- **Pins on a board.** `list_pinterest_boards` lists the account's boards; the chosen board's `boardId` goes in `controls.pinterestBoardId` (not the account's own id). Then `create_posts` with up to 5 images or 1 video.
- **Title and description.** The first line of the post's text becomes the pin's title (up to 100 characters) and the rest its description (up to 800).
- **Destination link.** `pinterestLink` sets the page the pin leads to.
- **Video pin covers.** A cover image you upload (`coverImageKey`) or a frame picked by its time in milliseconds (`coverTimestamp`).
- **Analytics.** On Pinterest Business accounts, `get_post_analytics` returns impressions and engagement for published pins, plus `pin_clicks`, `outbound_clicks`, and saves and save rate over a rolling 90 days (Pinterest's API has no lifetime save totals). Video pins add watch time, 10-second views and quartile views. `get_follower_history` gives the daily follower count and its change over a date range.

## Limits

- Every pin needs at least 1 image or a video, even a draft.
- Up to 5 images or 1 video per pin, never both. Videos up to 250 MB, images up to 10 MB.
- Title up to 100 characters and description up to 800.
- A scheduled pin needs `pinterestBoardId`; a draft can be saved without one.
- Pins can be scheduled up to a year ahead.

## Example prompts

- "List my Pinterest boards, then pin these three recipe photos to the Weeknight dinners board, linking to the recipe page, tomorrow at 8pm."
- "Schedule this video pin on the Home office ideas board for Saturday morning, with this image as the cover."
- "Which of last month's pins got the most outbound clicks?"

## More

- [Pinterest MCP server](https://postfa.st/mcp/pinterest) and [How to connect Claude to Pinterest](https://postfa.st/blog/connect-claude-to-pinterest) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
