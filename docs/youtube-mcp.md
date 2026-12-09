# YouTube MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients upload, schedule and publish YouTube Shorts and regular videos, with the title, privacy, playlist, custom thumbnail, language and caption file you choose. It posts to the YouTube channels you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your YouTube channel connected. One server covers all eleven networks PostFast posts to.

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

Setup for Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI and Kiro is in the [README](../README.md#quick-start). On the hosted server, give the video, thumbnail and caption file as public links; ChatGPT can also pass a file you attach. With the npm package, give a file on your computer.

## What it can do on YouTube

- **Shorts and regular videos.** `create_posts` with 1 video. `youtubeIsShort` is on by default; set it to false for a regular video. The post's text becomes the description.
- **Title and privacy.** `youtubeTitle` sets the title; without it, the first 100 characters of the text become the title. `youtubePrivacy` is `PUBLIC` (the default), `UNLISTED` or `PRIVATE`.
- **Details.** `youtubeTags`, `youtubeCategoryId` and `youtubeMadeForKids`. `youtubeContainsSyntheticMedia` discloses realistic altered or synthetic (AI) content.
- **Playlists.** `list_youtube_playlists` lists the channel's playlists; a playlist's `playlistId` goes in `youtubePlaylistId`.
- **Custom thumbnail.** An uploaded JPEG or PNG image in `youtubeThumbnailKey`: up to 10 MB, at least 640 px wide, 16:9 (1280x720 or larger).
- **Language and captions.** `youtubeLanguage` is a BCP-47 code such as `en`, `en-GB` or `pt-BR`; it sets both the spoken language and the title and description language. `youtubeCaptionKey` adds an uploaded .srt or .vtt file as the video's caption track in that language. The upload tools return it as type `CAPTION`.
- **First comment.** `firstComment` is posted under a public or unlisted video right after it goes live.
- **What went through.** `list_posts` shows each published post's `publishWarnings`: a first comment, thumbnail, caption track or playlist that YouTube didn't take, with a message to show you. The video itself stays published.
- **Analytics.** `get_post_analytics` returns impressions, reach, likes, comments and shares for published videos, plus average and total watch time. `get_follower_history` gives the daily subscriber count, approximate as YouTube reports it, and its change over a date range.

## Limits

- Every YouTube post needs 1 video, even a draft, and takes no images.
- Videos up to 250 MB.
- Title up to 100 characters (a longer one is refused), description up to 5,000. Neither can contain `<` or `>`.
- YouTube allows no comments on private videos, so a first comment needs a public or unlisted video. A private video with a first comment is refused, and with it every post in the same `create_posts` call.
- A caption file must be timed SRT or WebVTT (each caption with its start and end time), plain UTF-8, up to 10 MB. It needs `youtubeLanguage`, and a post takes one caption file.
- Custom thumbnails need a channel that has completed YouTube's phone verification (youtube.com/verify); otherwise the video keeps YouTube's own thumbnail.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Upload this video as a YouTube Short on Thursday at 5pm, title it 'How we pack orders' and add it to the Behind the scenes playlist."
- "Schedule this tutorial as an unlisted regular video with this thumbnail and the English captions from tutorial.srt."
- "Which of last month's YouTube videos had a thumbnail or caption that didn't go through?"

## More

- [YouTube MCP server](https://postfa.st/mcp/youtube) and [How to connect Claude to YouTube](https://postfa.st/blog/connect-claude-to-youtube) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md) · [Google Business Profile](google-business-profile-mcp.md)
