# LinkedIn MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish LinkedIn posts on your personal profile or a company page: text, up to 10 images, a video, or a PDF, Word or PowerPoint document shown as pages to swipe through. It posts to the LinkedIn profiles and company pages you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your LinkedIn account connected. When you connect it, PostFast adds your profile and lets you pick the company pages you manage. One server covers all eleven networks PostFast posts to.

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

Setup for Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI and Kiro is in the [README](../README.md#quick-start). On the hosted server, give images, videos and documents as public links; ChatGPT can also pass a file you attach. With the npm package, give a file on your computer.

## What it can do on LinkedIn

- **Profile and company page posts.** `create_posts` to any connected LinkedIn account: `list_accounts` shows your profile and each company page as its own account.
- **Text, images and video.** Text-only posts work. A post carries up to 10 images or 1 video.
- **Documents.** Upload a PDF, Word (.doc, .docx) or PowerPoint (.ppt, .pptx) file; the upload tools return it as type `DOCUMENT`. Its key goes in `linkedinAttachmentKey` and its title in `linkedinAttachmentTitle`, and LinkedIn shows it in the post as pages readers swipe through.
- **Analytics for company pages.** `get_post_analytics` returns impressions, reach, likes, comments and shares for published company page posts, plus watch time on videos. `get_follower_history` gives a company page's daily follower count and its change over a date range.

## Limits

- Text up to 3,000 characters.
- Up to 10 images or 1 video per post, never both. Videos up to 250 MB, images up to 10 MB.
- A document is up to 60 MB, and a post with a document carries no images or video: a post with both fails to publish. The document goes on every LinkedIn post in the same `create_posts` call, so a LinkedIn post with other media or another document needs its own call.
- Without `linkedinAttachmentTitle`, the post shows the title "Document".
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Turn this blog post into a LinkedIn post for our company page and schedule it for Tuesday at 9am."
- "Post slides.pdf to my LinkedIn profile as a document titled '5 lessons from our launch' on Wednesday at 8am."
- "How did our company page's LinkedIn posts do last month, and how many followers did the page gain?"

## More

- [LinkedIn MCP server](https://postfa.st/mcp/linkedin) and [How to connect Claude to LinkedIn](https://postfa.st/blog/connect-claude-to-linkedin) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
