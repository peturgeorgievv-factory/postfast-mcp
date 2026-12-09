# Bluesky MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish Bluesky posts with text, up to 10 images or a video. It posts to the Bluesky accounts you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your Bluesky account connected. PostFast connects it with your handle and a password; use an app password, which you can revoke in Bluesky's settings at any time. One server covers all eleven networks PostFast posts to.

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

## What it can do on Bluesky

- **Posts.** `create_posts` with text only, up to 10 images, or 1 video.
- **Several posts at once.** Up to 15 posts in one `create_posts` call, each with its own time, and the same call can post to your other networks too.
- **Follower growth.** `get_follower_history` gives the account's daily follower count and its change over a date range.

## Limits

- Text up to 300 characters. Text-only posts work.
- Up to 10 images or 1 video per post, never both.
- Images up to 2 MB each (JPEG, PNG, GIF or WebP); a video is 1 MP4 file of up to 100 MB.
- Bluesky's own rules for video: an account hosted by Bluesky needs a confirmed email address before its first video, and Bluesky allows each account up to 25 videos or 10 GB a day.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Post this update to Bluesky at 10am tomorrow, trimmed to 300 characters."
- "Schedule these four screenshots on Bluesky for Thursday at 3pm with a one-line caption."
- "How many Bluesky followers did we gain in the last 30 days?"

## More

- [Bluesky MCP server](https://postfa.st/mcp/bluesky) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
