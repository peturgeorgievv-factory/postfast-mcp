# PostFast

This power connects Kiro to PostFast, a social media scheduler. Its tools schedule and publish posts, including video, to Instagram, TikTok, Facebook, YouTube, LinkedIn, X, Threads, Pinterest, Bluesky, Telegram and Google Business Profile. They also read and answer comments on Instagram, Facebook, TikTok and Threads, and report how published posts performed.

## Setup

The tools work in one PostFast workspace, through its API key in the `POSTFAST_API_KEY` environment variable.

1. Get a key: in PostFast at https://app.postfa.st, open API in the sidebar and click Generate API Key. New to PostFast? Start the 7-day free trial at https://app.postfa.st.
2. Make the key visible to Kiro. On macOS or Linux, add `export POSTFAST_API_KEY=<your key>` to your shell profile (`~/.zshrc` or `~/.bashrc`). On Windows, run `setx POSTFAST_API_KEY <your key>`. Then restart Kiro.
3. If Kiro asks you to approve `POSTFAST_API_KEY`, approve it. In Kiro IDE you can also add it to the Mcp Approved Env Vars setting.

The server starts with `npx`, so Node.js 18 or later must be installed.

## Where to start

- Call `list_accounts` first. It shows the connected social accounts and whether each one can publish.
- The `social-media-post` skill covers creating, scheduling and managing posts.
- The `social-inbox` skill covers reading, answering and moderating comments.

If the PostFast tools are missing, or a call fails with 401, the key is missing or wrong: walk the user through the setup above.
