# dsh-postfast

[PostFast](https://postfa.st), the social media scheduler, for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Plan, schedule and approve posts, answer comments, and see how your posts perform, from a chat with your agent. PostFast publishes to Instagram, TikTok, Facebook, YouTube, LinkedIn, X, Threads, Pinterest, Bluesky, Telegram and Google Business Profile.

The plugin connects DeepSeek Harness to PostFast's hosted MCP server, `https://mcp.postfa.st/mcp`, and adds five skills. It is configuration and text only: it has no code and no dependencies.

## Install

You need DeepSeek Harness 0.3.0-rc.5 or later, and a PostFast account with at least one social account connected. New accounts at [postfa.st](https://postfa.st) start with a 7-day free trial, no card needed.

**1. Add the plugin.** In the app, open **Plugins**, choose **Add plugin** and enter `dsh-postfast`. Or in a terminal:

```sh
dsh plugin --profile web add dsh-postfast
```

**2. Get your API key.** Log in to [PostFast](https://app.postfa.st/dashboard) and open **API** in the sidebar. A workspace has one key, shown only when it is generated. If another tool already uses this workspace's key, use the same one here: generating a new key stops the old one everywhere.

**3. Save the key in DeepSeek Harness.** Open **Plugins**, turn on **Connectors** (under Experimental) if it is off, open `postfast` under Connectors, paste the key into **Token** and save. The empty field already says "Saved", also when there is no key yet.

Or put the key in `~/.dsh/.env` and restart DeepSeek Harness. An environment variable of the same name works too.

```
POSTFAST_API_KEY=your-api-key-here
```

Then ask, for example:

- "Schedule a post for our Instagram and LinkedIn tomorrow at 9am about the autumn menu, with the photo at this link."
- "Which comments on my posts haven't been answered yet? Draft replies."
- "Turn this blog post into a week of posts for X, LinkedIn and Threads."
- "How did our posts do last week?"

Without a key the plugin stays idle: it contacts nobody and reports no errors, and the agent can tell you how to add one.

## What's inside

| Skill | What your agent does with it |
| --- | --- |
| `get-started` | Checks that PostFast is connected, lists your social accounts and offers reconnect links for any that stopped working, then suggests a first step. |
| `schedule-posts` | Checks which accounts are connected, writes each post to fit its network, creates it on hold, shows you the preview, and schedules it after your yes. Also saves drafts, edits and reschedules posts, and explains failed posts. |
| `manage-comments` | Finds comments nobody has answered on TikTok, Instagram, Facebook and Threads, drafts replies, and sends each one only after you have seen it and agreed. Hides, restores and deletes comments the same way. |
| `repurpose-content` | Turns an article, newsletter, transcript or web page into a week of posts for your networks, then schedules them with your approval. |
| `performance-report` | Summarizes reach, engagement and follower growth per network for a period, with your best and weakest posts and what to post more of. |

PostFast's tools load when the agent needs them, so they don't fill every request: until then the agent sees only their names and a line about each.

## What the PostFast tools can do

Besides reading your workspace's social accounts, posts, comments and analytics, the PostFast tools can change things in PostFast and on your social networks:

- **Publish**: approve posts, which PostFast then publishes to your social accounts at their scheduled time.
- **Change**: edit or reschedule posts that haven't been published yet: their text, first comment, media, time and network settings. A post you already approved goes out with the changes at its scheduled time.
- **Send**: post public replies to comments, send Instagram private replies to comments, email a link for connecting a social account, and send a test event to a webhook endpoint.
- **Delete**: delete posts from PostFast, one at a time or up to 100 at once (a post that has already been published stays on its network), delete comments from the network for good, and delete webhook endpoints.
- **Change access**: create links that connect social accounts to your workspace, and add or change webhook endpoints, the web addresses PostFast sends events about your posts and accounts to (a post published or failed, an account connected or disconnected).
- **Moderate and organize**: hide comments or show them again, and assign, snooze or close comment conversations.

The tools can't make payments or change your PostFast plan, billing or workspace members.

## Your yes in the chat is the check

PostFast keeps every post the agent creates on hold, and the skills tell the agent to show you what will be published, where and when, and to approve it only after your yes. Comment replies and deletions have a preview first.

DeepSeek Harness itself doesn't ask you before it runs a PostFast tool. Read the preview before you say yes, and don't give the key to an agent that works unattended unless it may publish on its own.

## Your key and your data

- The key gives full access to one PostFast workspace, webhook endpoints included, whatever your own role there is. DeepSeek Harness sends it only to `https://mcp.postfa.st/mcp`, in the `Authorization` header.
- A key saved in the app is kept in `~/.dsh/.credentials.yaml`, which only your user can read. The plugin's configuration holds only the name `POSTFAST_API_KEY`, so the key isn't in the output of `dsh --dump-config`.
- Every tool call goes to PostFast's server and acts on your PostFast account. The server sends the list of tools when it connects, so the tools can change without a new version of this plugin.
- When you give the agent a link to an image, a video, a caption file or a document, PostFast's server downloads the file from that link.
- When you add a webhook endpoint, PostFast sends each event you chose for it, with the post's or the account's details, to that web address until the endpoint is turned off or deleted. When you ask for a connect link to be emailed, PostFast sends that email.
- The plugin itself collects and sends no usage data. Read PostFast's [privacy policy](https://postfa.st/privacy).

## Remove

```sh
dsh plugin --profile web remove dsh-postfast
```

A key saved in the app stays in `~/.dsh/.credentials.yaml` until you delete its `POSTFAST_API_KEY` line. To cut off everything that uses the key, generate a new one in PostFast. Posts you already approved stay scheduled in PostFast and still go out.

## Good to know

- **A photo or video on your computer:** the agent can't attach a file to a tool call. Give it a public link that downloads the file.
- **PostFast already added by hand:** DeepSeek Harness loads one server per name. If you added one named `postfast` yourself, delete it and save the key as described above.
- **One-shot tasks:** the plugin works in the `web` profile, which the app uses. The `headless` profile has no MCP server manager, so PostFast can't connect there.
- Help: [help.postfa.st](https://help.postfa.st).

PostFast's packages on npm are `postfast`, `postfast-mcp`, `dsh-postfast`, `n8n-nodes-postfast` and `strapi-plugin-postfast`.

## License

MIT
