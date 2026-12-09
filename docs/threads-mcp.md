# Threads MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish Threads posts with text, images, video and carousels, set each post's topic, and read and answer the replies to your posts. It posts to the Threads accounts you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your Threads account connected. One server covers all eleven networks PostFast posts to.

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

## What it can do on Threads

- **Posts and carousels.** `create_posts` with text only, or with up to 10 images and videos, mixed if you like.
- **Topics.** `threadsTopicTag` sets the post's topic: one topic of 1 to 50 characters, without `.` or `&`. It takes precedence over a #hashtag in the text, which then stays plain text.
- **First reply.** `firstComment` is posted as a reply under your post right after it goes live.
- **Replies inbox.** `list_inbox_conversations` and `list_inbox_items` read the replies to your Threads posts as they arrive (the inbox calls them comments). The assistant can answer one publicly (up to 500 characters) and hide or unhide it. On the hosted server each answer is shown to you as a preview and sent only after you say yes (`preview_comment_reply` then `reply_to_comment`). With the npm package the same actions are `reply_to_inbox_item` and `set_inbox_item_state`.
- **Analytics.** `get_post_analytics` returns impressions, reach, likes, comments and shares for published posts. Posts published in the 60 days before you connected the account are imported, with their metrics. `get_follower_history` gives the daily follower count and its change over a date range.

## Limits

- Text up to 500 characters. Text-only posts work.
- Up to 10 images and videos per post. Videos up to 250 MB, images up to 10 MB.
- One topic per post. A `create_posts` call shares its `controls` across every post in it, so Threads posts with different topics go in separate calls.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Post this on Threads at 9am tomorrow with the topic 'Product design', and add the link in a reply under it."
- "Make a Threads carousel from these four photos and this clip, and schedule it for Sunday at noon."
- "Show me the new replies on our Threads posts and suggest answers to the questions."

## More

- [Threads MCP server](https://postfa.st/mcp/threads) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
