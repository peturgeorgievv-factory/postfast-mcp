# Google Business Profile MCP server

PostFast's MCP server lets Claude, ChatGPT, Cursor and other MCP clients schedule and publish Google Business Profile posts (updates, events and offers, with an optional image and a call-to-action button) to the business locations you pick. They show on your profile in Google Search and Maps. It posts to the Google Business Profile accounts you connect to [PostFast](https://postfa.st).

## Add it to your assistant

You need a PostFast account (a 7-day free trial is available) with your Google Business Profile connected through Google's sign-in. PostFast syncs the account's locations, and a post goes to one of them, so the account needs at least one location. One server covers all eleven networks PostFast posts to.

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

Setup for Claude Desktop, Claude Code, Cursor, VS Code, Gemini CLI and Kiro is in the [README](../README.md#quick-start). On the hosted server, give the image as a public link; ChatGPT can also pass a file you attach. With the npm package, give a file on your computer.

## What it can do on Google Business Profile

- **Posts per location.** `list_gbp_locations` lists the account's locations; the chosen location's `locationId` goes in `controls.gbpLocationId`. Then `create_posts` with text, or text and 1 image.
- **Updates, events and offers.** `gbpTopicType` is `STANDARD`, `EVENT` or `OFFER`. Events and offers take a title (`gbpEventTitle`, up to 58 characters) and start and end dates (`gbpEventStartDate`, `gbpEventEndDate`). Offers can also carry a coupon code (`gbpOfferCouponCode`), a redeem link (`gbpOfferRedeemUrl`) and terms (`gbpOfferTerms`).
- **A button.** `gbpCallToActionType` is `BOOK`, `ORDER`, `SHOP`, `LEARN_MORE`, `SIGN_UP` or `CALL`, and `gbpCallToActionUrl` is where it leads. A `CALL` button needs no link, and offers don't use the button link.
- **Several locations.** A `create_posts` call shares its `controls`, `gbpLocationId` included, across every post in it, so the assistant makes one call per location.

## Limits

- Text up to 1,500 characters. Text-only posts work.
- At most 1 image per post (JPEG or PNG, up to 10 MB), and no video.
- A scheduled post needs `gbpLocationId`; a draft can be saved without one.
- Posts can be scheduled up to a year ahead.

## Example prompts

- "Post this week's opening hours update to our Main Street location tomorrow morning, with a Call button."
- "Create a Google Business Profile event for our wine tasting on March 14 from 6 to 9pm with this photo and a Book button that links to our booking page."
- "Run a 20% off offer on all three of our locations from Monday to Sunday with the code SPRING20."

## More

- [Google Business Profile MCP server](https://postfa.st/mcp/google-business-profile) on postfa.st
- [Every tool the server has](../README.md#available-tools)
- Other networks: [Instagram](instagram-mcp.md) · [TikTok](tiktok-mcp.md) · [YouTube](youtube-mcp.md) · [LinkedIn](linkedin-mcp.md) · [Facebook](facebook-mcp.md) · [X (Twitter)](x-twitter-mcp.md) · [Pinterest](pinterest-mcp.md) · [Threads](threads-mcp.md) · [Bluesky](bluesky-mcp.md) · [Telegram](telegram-mcp.md)
