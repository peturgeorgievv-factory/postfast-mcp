# Instagram MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish Instagram feed posts, carousels, Reels and Stories, and read and answer the comments on your posts. It posts to the Instagram professional accounts (Business or Creator) that you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your Instagram account connected. Instagram's API publishes only to professional accounts, so switch a personal account to Business or Creator in the Instagram app first. One server covers all eleven networks PostFast posts to.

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

## What it can do on Instagram

- **Feed posts, carousels, Reels and Stories.** `create_posts` with `controls.instagramPublishType` set to `TIMELINE`, `REEL` or `STORY`. A carousel is a `TIMELINE` post with 2 to 10 images and videos, mixed if you like. Reels show on your grid too; `instagramPostToGrid` set to false keeps one off it.
- **Trial reels.** `instagramTrialReelStrategy` shows a Reel to non-followers first: `MANUAL` means you graduate it to your followers in the Instagram app, `SS_PERFORMANCE` lets Instagram graduate it if it performs well.
- **Collaborators.** `instagramCollaborators` invites other accounts to the post by username.
- **Location tags.** `search_places` finds a venue or address; its id goes in `instagramLocationId`.
- **Reel covers.** A cover image you upload (`coverImageKey`) or a frame picked by its time in milliseconds (`coverTimestamp`).
- **Music on Reels.** `list_instagram_audio` lists what is trending, or searches by title or artist, among music or creators' original sounds. The chosen track's `audioId` goes in `instagramAudioId`, and `instagramAudioVolume` and `instagramVideoVolume` set how loud the track and the video's own sound are, from 1 to 100.
- **First comment.** `firstComment` is posted under the post right after it goes live, up to 2,200 characters.
- **AI label.** `instagramIsAiGenerated` adds Instagram's "AI info" label to the whole post.
- **Comments inbox.** `list_inbox_conversations` and `list_inbox_items` read the comments on your posts as they arrive. The assistant can reply publicly under a comment (up to 2,200 characters), send one private reply to a comment (it arrives as a direct message; once per comment, within 7 days of it, up to 1,000 bytes), and hide, unhide or delete comments. On the hosted server each reply, private reply and deletion is shown to you as a preview and carried out only after you say yes: `preview_comment_reply` then `reply_to_comment`, `preview_private_reply` then `send_private_reply`, `preview_comment_deletion` then `delete_comment`. With the npm package the same actions are `reply_to_inbox_item`, `send_inbox_private_reply` and `set_inbox_item_state`.
- **Analytics.** `get_post_analytics` returns impressions, reach, likes, comments and shares for published posts, plus `saveRate` on feed posts, Reels and carousels, and `reelsSkipRate` and watch time on Reels. Posts published in the 60 days before you connected the account are imported, with their metrics. `get_follower_history` gives the daily follower count and its change over a date range.

## Limits

- Instagram publishes through its API only to professional accounts (Business or Creator).
- Every Instagram post needs at least 1 image or video, even a draft.
- Up to 10 images and videos per post. Videos up to 250 MB, images up to 10 MB.
- Captions up to 2,200 characters, with at most 5 hashtags. Links in captions can't be clicked on Instagram.
- A location tag goes on a single image, video, Reel or Story, not on a carousel, and a trial reel takes no collaborators.
- Music goes only on a single video, which Instagram publishes as a Reel. The track plays from its beginning and can't be changed after publishing. Some accounts need a [one-time reconnect](https://help.postfa.st/instagram/connect-your-instagram-account) before they can add music.
- The AI label is set when the post is created and can't be added or removed after it is published.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Schedule this video as an Instagram Reel for Friday at 6pm with the caption below, and use the frame at 3 seconds as the cover."
- "Make a carousel from these five product photos, tag our shop's location, and schedule it for tomorrow at 9am."
- "Show me the unread comments on our Instagram posts and draft replies to the questions. Send them once I approve."

## More

- [Instagram MCP server](https://postfa.st/mcp/instagram) and [How to connect Claude to Instagram](https://postfa.st/blog/connect-claude-to-instagram) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
