# Facebook MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish Facebook Page posts, link carousels, Reels and Stories, and read and answer the comments on your Page's posts. It posts to the Facebook Pages you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your Facebook Page connected. You sign in with Facebook and pick the Pages to add. One server covers all eleven networks PostFast posts to.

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

## What it can do on Facebook

- **Feed posts, Reels and Stories.** `create_posts` with `controls.facebookContentType` set to `POST`, `REEL` or `STORY`. Feed posts can be text only, up to 10 images, or 1 video.
- **Link carousels.** `facebookCarouselMainLink` on a feed post with 2 to 10 images publishes it as a carousel whose cards link to that address. `facebookCarouselShowEndCard` adds Facebook's end card after the last card.
- **Audience and place.** `facebookTargetCountries` shows a feed post only to people in up to 25 countries (two-letter codes). `search_places` finds a venue or address, and its id goes in `facebookPlaceId` to tag the place on a feed post.
- **Reels options.** `facebookReelsCollaborators` adds collaborators to a Reel, and a cover image you upload goes in `coverImageKey`.
- **AI label.** `facebookIsAiGenerated` adds Facebook's "AI content" label to a Reel or a video Story.
- **First comment.** `firstComment` is posted under the post right after it goes live (Stories take no comments).
- **Comments inbox.** `list_inbox_conversations` and `list_inbox_items` read the comments on your Page's posts as they arrive. The assistant can reply publicly under a comment (up to 8,000 characters) and hide, unhide or delete comments. On the hosted server each reply and deletion is shown to you as a preview and carried out only after you say yes: `preview_comment_reply` then `reply_to_comment`, `preview_comment_deletion` then `delete_comment`. With the npm package the same actions are `reply_to_inbox_item` and `set_inbox_item_state`.
- **Analytics.** `get_post_analytics` returns impressions, reach, likes, comments and shares for published posts, plus average and total watch time and video views on videos. Posts published in the 60 days before you connected the Page are imported, with their metrics. `get_follower_history` gives the Page's daily follower count and its change over a date range.

## Limits

- Posts go to the Facebook Pages you manage, not to personal profiles or groups.
- Text up to 63,206 characters. Text-only posts work on feed posts; Reels and Stories need media.
- Up to 10 images or 1 video per post, never both. Videos up to 250 MB, images up to 10 MB.
- Country targeting and place tags work on feed posts only, not on Reels, Stories or videos.
- The AI label works on Reels and video Stories only. On any other Facebook post it is refused, and with it every post in the same `create_posts` call, so put feed posts and photo Stories in a separate call. It is set when the post is created and can't be added or removed after it is published.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Post these four photos from Saturday's event to our Facebook Page tomorrow at 10am and tag the venue."
- "Schedule this video as a Facebook Reel for Friday at 6pm with our cover image, and label it as AI-generated."
- "Make a link carousel from these three product images that points to our spring sale page, and show it only in the US and Canada."

## More

- [Facebook MCP server](https://postfa.st/mcp/facebook) and [How to connect Claude to Facebook](https://postfa.st/blog/connect-claude-to-facebook) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
