# PostFast for Hermes Agent

Plan, schedule and approve social media posts, answer comments, and see how your posts perform, from a chat with Hermes. This plugin connects Hermes to [PostFast](https://postfa.st), which publishes to Instagram, TikTok, Facebook, YouTube, LinkedIn, X, Threads, Pinterest, Bluesky, Telegram and Google Business Profile.

Nothing goes out without your yes. Hermes creates every post in PostFast on hold and shows you what will be published, where and when. It approves a post only after you agree, and PostFast then publishes it at its scheduled time. Comment replies and deletions work the same way: you see each one first.

## Install

You need Hermes Agent 1.0.0 or later, and a PostFast account with at least one social account connected. New accounts start with a 7-day free trial, no card needed.

```sh
hermes plugins install postfast
hermes mcp login postfast
```

The second command opens your browser. Sign in with your PostFast account, choose the workspace Hermes should use by default, and allow access. There is no API key to copy. Then start a new chat, or send `/reload mcp` in an open one, and ask, for example:

- "Schedule a post for our Instagram and LinkedIn tomorrow at 9am about the autumn menu, with the photo at this link."
- "Which comments on my posts haven't been answered yet? Draft replies."
- "Turn this blog post into a week of posts for X, LinkedIn and Threads."
- "How did our posts do last week?"

## What's inside

| Skill | What Hermes does with it |
| --- | --- |
| `get-started` | Checks that PostFast is connected, helps you pick the workspace, lists your social accounts and offers reconnect links for any that stopped working, then suggests a first step. |
| `schedule-posts` | Checks which accounts are connected, writes each post to fit its network, creates it on hold, shows you the preview, and schedules it after your yes. Also saves drafts, edits and reschedules posts, and explains failed posts. |
| `manage-comments` | Finds comments nobody has answered on TikTok, Instagram, Facebook and Threads, drafts replies, and sends each one only after you have seen it and agreed. Hides, restores and deletes comments the same way. |
| `repurpose-content` | Turns an article, newsletter, transcript or web page into a week of posts for your networks, then schedules them with your approval. |
| `performance-report` | Summarizes reach, engagement and follower growth per network for a period, with your best and weakest posts and what to post more of. |

Besides the skills there is only the address of PostFast's server. The plugin has no code, hooks, shell commands or background processes.

## What the PostFast tools can do

Besides reading your workspaces, social accounts, posts, comments and analytics, the PostFast tools can change things in PostFast and on your social networks:

- **Publish**: approve posts, which PostFast then publishes to your social accounts at their scheduled time.
- **Change**: edit or reschedule posts that haven't been published yet: their text, first comment, media, time and network settings. A post you already approved goes out with the changes at its scheduled time.
- **Send**: post public replies to comments, send Instagram private replies to comments, email a link for connecting a social account, and send a test event to a webhook endpoint.
- **Delete**: delete posts from PostFast, one at a time or up to 100 at once (a post that has already been published stays on its network), delete comments from the network for good, and delete webhook endpoints.
- **Change access**: create links that connect social accounts to your workspace, and add or change webhook endpoints, the web addresses PostFast sends events about your posts and accounts to (a post published or failed, an account connected or disconnected). Only workspace admins can manage webhook endpoints.
- **Moderate and organize**: hide comments or show them again, and assign, snooze or close comment conversations.

The tools can't make payments or change your PostFast plan, billing or workspace members.

## Hermes asks before each tool call

The plugin marks the PostFast server as untrusted, so Hermes asks you before every PostFast tool call, including the ones that only read. You can allow a tool once, for the session, or permanently.

To be asked less, permanently allow the tools that only read, such as `list_accounts`, `list_posts` and `get_post_analytics`. Keep the question for the ones that publish, send or delete, such as `approve_posts`, `reply_to_comment` and `delete_comment`.

- When nobody can answer, as in a scheduled job or `hermes chat -q`, Hermes refuses every PostFast tool you haven't allowed permanently.
- With approvals switched off (`--yolo`, or `approvals.mode: off` in the config), Hermes doesn't ask. The yes you give in the chat is then the only check before a post goes out.

## Data and privacy

- Every tool call goes to PostFast's server at `https://mcp.postfa.st/mcp` and acts on your PostFast account. The server gives Hermes the list of tools when it connects, so the tools can change without a new version of this plugin.
- Through that server Hermes reads your PostFast workspaces, connected accounts, posts, comments and analytics. It sends what you ask it to act on: post text, media, times, target accounts and network settings; comment replies and moderation; approvals, changes and deletions of posts; and webhook endpoints. PostFast then publishes to the networks you connected.
- When you give Hermes a link to an image, a video, a caption file or a document, PostFast's server downloads the file from that link.
- When you add a webhook endpoint, PostFast sends each event you chose for it, with the post's or the account's details, to that web address until the endpoint is turned off or deleted. When you ask for a connect link to be emailed, PostFast sends that email.
- When you ask Hermes to repurpose a web page, Hermes reads it with its own tools.
- Sign-in is OAuth at `https://api.postfa.st`. Hermes keeps the sign-in in the `mcp-tokens` folder of its own home, normally `~/.hermes`.
- The plugin itself collects and sends no usage data. Read PostFast's [privacy policy](https://postfa.st/privacy).

## Sign out or remove

```sh
hermes mcp logout postfast
hermes plugins remove postfast
```

The first command deletes the sign-in from this computer, the second removes the plugin. Removing the plugin alone keeps the sign-in. Posts you already approved stay scheduled in PostFast and still go out.

## Good to know

- **A photo or video on your computer:** Hermes can't attach a file to a tool call. Give it a public link that downloads the file.
- **PostFast already added by hand:** if your entry in the Hermes config is named `postfast`, Hermes keeps using it and the plugin adds the skills. From then on Hermes asks before each PostFast tool call, unless your entry sets `trust: full`.
- **One server per name:** if another plugin also brings a server named `postfast`, Hermes loads one of the two and skips the other with a warning.
- Help: [help.postfa.st](https://help.postfa.st).

## License

MIT
