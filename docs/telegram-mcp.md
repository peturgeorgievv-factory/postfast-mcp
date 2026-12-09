# Telegram MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish posts to your Telegram channels and groups: text, photos and videos, up to 10 items per post. It posts through the PostFast bot to the channels and groups you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your Telegram channel or group connected. To connect one, add `@postfastapp_bot` as an admin of the channel or group (for a channel, with permission to manage and edit messages), paste the connect code PostFast shows you into the channel's or group's description, then enter its @username, or a message link for a private one, in PostFast. You can remove the code once it is connected. One server covers all eleven networks PostFast posts to.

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

Setup for Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI and Kiro is in the [README](../README.md#quick-start). On the hosted server, give photos and videos as public links; ChatGPT can also pass a file you attach. With the npm package, give a file on your computer.

## What it can do on Telegram

- **Channel and group posts.** `create_posts` with text only, or with up to 10 photos and videos, mixed. In a channel the post appears as the channel; in a group, Telegram shows the bot's name next to it.
- **Several channels at once.** Up to 15 posts in one `create_posts` call, each to its own channel or group and at its own time.
- **Subscriber growth.** `get_follower_history` gives a channel's daily subscriber count, or a group's member count, and its change over a date range, as long as the PostFast bot stays in the chat.

## Limits

- Text up to 4,096 characters. Text-only posts work.
- Up to 10 photos and videos per post, at most 3 of them videos. Videos up to 50 MB, images up to 10 MB.
- The PostFast bot must be an admin of the channel or group.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Post this announcement to our Telegram channel at 9am tomorrow with these three photos."
- "Schedule the weekly digest below in our Telegram channel every Monday at 8am for the next four weeks."
- "How many members did our Telegram channel gain this month?"

## More

- [Telegram MCP server](https://postfa.st/mcp/telegram) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
