# X (Twitter) MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish posts on X (formerly Twitter): text, up to 4 images or a video, a reply under the post, and reposts of existing posts. It posts to the X accounts you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your X account connected. One server covers all eleven networks PostFast posts to.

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

## What it can do on X

- **Posts.** `create_posts` with text, up to 4 images, or 1 video. Text-only posts work.
- **A reply under the post.** `firstComment` goes out as a reply under your post right after it is published, for a link or a follow-up line.
- **Reposts.** `xRetweetUrl` reposts an existing post by its URL. The new post's own text and media are ignored.
- **Batches.** Up to 15 posts in one `create_posts` call, each with its own time, for a week of posts at once.

## Limits

- 280 characters per post on a free X account, or 4,000 with a paid X subscription (Basic, Premium or Premium+). PostFast reads the account's subscription from X when the account connects and checks each post against it when the post is created; if X didn't report one, it allows 4,000. Every link counts as 23 characters, however long it is.
- Up to 4 images or 1 video per post, never both. Videos up to 250 MB, images up to 10 MB.
- Posts with a link need an active paid PostFast plan. During the trial, or while a payment is failing, a scheduled X post with a link in its text or first comment (a bare domain such as example.com counts) is refused, and so is every post in the same call. Drafts aren't checked; send the post without the link, or save it as a draft.
- Each X account publishes up to 6 posts a day, or 9 on the Pro and Enterprise plans.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Schedule this as an X post for 8am tomorrow, and put the article link in a reply under it."
- "Shorten this announcement to fit in 280 characters and schedule it on X for Monday at 9am with these two screenshots."
- "Repost https://x.com/example/status/123 from our X account at noon on Friday."

## More

- [X MCP server](https://postfa.st/mcp/x) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
