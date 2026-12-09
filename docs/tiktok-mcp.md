# TikTok MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish TikTok videos and photo posts, send drafts to your TikTok inbox, add licensed sounds, and read and answer the comments on your posts. It posts to the TikTok accounts you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your TikTok account connected. One server covers all eleven networks PostFast posts to.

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

Setup for Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI and Kiro is in the [README](../README.md#quick-start). On the hosted server, give videos and images as public links; ChatGPT can also pass a file you attach. With the npm package, give a file on your computer.

## What it can do on TikTok

- **Videos and photo posts.** `create_posts` with 1 video, or with up to 10 images for a photo post. `tiktokTitle` gives a photo post its title (up to 90 characters) and makes the whole text its description; without it, the text before the first line break becomes the title.
- **Drafts in the TikTok app.** `tiktokIsDraft` sends the post to the account's TikTok inbox instead of publishing it. You finish it in the TikTok app and pick its audience there, which is also the way to post privately. TikTok drops the caption, hashtags and settings of a video draft, so you add them when you finish it; a photo draft keeps its title and caption.
- **Sounds.** `list_tiktok_sounds` lists up to 100 trending tracks from TikTok's Commercial Music Library, by genre, country and trending period (a day, a week, 30 or 90 days). The chosen track's `musicSoundId` goes in `tiktokMusicSoundId`, on photo and video posts; on a video it plays at half volume over the video's own sound, also at half. On photo posts, `tiktokAutoAddMusic` lets TikTok pick a sound instead.
- **Post settings.** `tiktokAllowComments`, `tiktokAllowDuet` and `tiktokAllowStitch` turn comments, duets and stitches on or off. `tiktokBrandOrganic` and `tiktokBrandContent` disclose a post that promotes your own brand or someone else's. `tiktokIsAigc` labels the post as AI-generated.
- **Video covers.** A cover image you upload (`coverImageKey`) or a frame picked by its time in milliseconds (`coverTimestamp`).
- **First comment.** `firstComment` is posted under the post right after it goes live, up to 1,200 characters.
- **Comments inbox.** `list_inbox_conversations` and `list_inbox_items` read the comments on your TikTok posts as they arrive. The assistant can reply publicly under a comment (up to 1,200 characters) and hide, unhide or delete comments. On the hosted server each reply and deletion is shown to you as a preview and carried out only after you say yes: `preview_comment_reply` then `reply_to_comment`, `preview_comment_deletion` then `delete_comment`. With the npm package the same actions are `reply_to_inbox_item` and `set_inbox_item_state`.
- **Analytics.** `get_post_analytics` returns impressions, reach, likes, comments and shares for published posts, plus average and total watch time and the full-video watch rate, which TikTok reports about 24 to 48 hours after publishing. Posts published in the 60 days before you connected the account are imported, with their metrics. `get_follower_history` gives the daily follower count and its change over a date range.

## Limits

- Every TikTok post needs 1 video or at least 1 image, even a draft.
- 1 video or up to 10 images per post, never both. Videos up to 250 MB, images up to 10 MB.
- Text up to 4,000 characters on a photo post and 2,200 on a video.
- A chosen sound and `tiktokAutoAddMusic` can't go on the same post, and sounds aren't added to drafts.
- A first comment needs comments turned on for the post and a TikTok account that can post comments.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Post this video to TikTok tomorrow at 7pm with duets and stitches off, and add a first comment asking which tip people will try first."
- "Turn these six photos into a TikTok photo post titled 'Studio tour' and pick a trending pop sound for it."
- "Send this video to my TikTok inbox as a draft so I can finish it in the app."

## More

- [TikTok MCP server](https://postfa.st/mcp/tiktok) and [How to connect Claude to TikTok](https://postfa.st/blog/connect-claude-to-tiktok) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
