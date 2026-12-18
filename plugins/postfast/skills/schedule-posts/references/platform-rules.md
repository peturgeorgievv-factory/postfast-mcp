# Platform rules for PostFast posts

Check every post against these rules before you create it. They follow what PostFast validates. If a tool description or an error from the PostFast connector says something different, the connector is right: follow it and tell the user what changed.

## Text length

| Network | Limit (characters) |
| --- | --- |
| X | 280. Up to 4,000 only when the user says the account has X Premium |
| Threads | 500 |
| Bluesky | 300 |
| Instagram | 2,200, with at most 5 hashtags |
| TikTok | 4,000 on photo posts, 2,200 when the post has a video |
| LinkedIn | 3,000 |
| Facebook | 63,206 |
| YouTube | Title 100; without a title, the first 100 characters of the text become the title. Description 5,000. No `<` or `>` in either |
| Pinterest | The first line is the pin title, up to 100. The rest is the description, up to 800 |
| Google Business Profile | 1,500 |
| Telegram | 4,096 |

PostFast rejects text over the limit when you create the post (error `contentLength.<network>`; on X it checks the account's own plan). Check the length first, and when a text is too long, tell the user and offer a shorter version, or to split it into separate posts.

Links: on X every link counts as 23 characters, however long it is. Links in Instagram and TikTok captions can't be clicked, so for those, point people to the link in the account's bio, or leave the link out. A pin's destination goes in `pinterestLink`, and a Google Business Profile post can carry a button (see the settings below).

## Media

Media is required on TikTok, Instagram, Pinterest and YouTube (one video), even for a draft. If the user wants to post there and has given you no image or video, ask for one before you create anything. X, LinkedIn, Facebook, Threads, Bluesky, Telegram and Google Business Profile accept text-only posts.

| Network | Media per post |
| --- | --- |
| X | Up to 4 images, or 1 video |
| TikTok | 1 video, or up to 10 images (a photo post) |
| Instagram | Up to 10 items in total, images and videos mixed |
| YouTube | 1 video, no images |
| Facebook | Up to 10 images, or 1 video |
| LinkedIn | Up to 10 images, or 1 video, or 1 document (see LinkedIn below) |
| Threads | Up to 10 items in total, images and videos mixed |
| Pinterest | Up to 5 images, or 1 video |
| Google Business Profile | 1 image, no video |
| Bluesky | Up to 10 images, or 1 video |
| Telegram | Up to 10 items in total, at most 3 of them videos |

- Where the table says "or", a post carries only one of them, never a mix.
- File types: JPEG, PNG, GIF and WebP images; MP4, WebM and MOV videos; .srt and .vtt caption files for YouTube; PDF, Word (.doc, .docx) and PowerPoint (.ppt, .pptx) documents for LinkedIn. Caption files and documents never go in `mediaItems`: they go in `youtubeCaptionKey` and `linkedinAttachmentKey` (see below).
- Set each `mediaItems[].type` to IMAGE or VIDEO to match the uploaded file; a mismatch is rejected. `sortOrder` (from 0) sets the order of a carousel.
- Videos can be up to 250 MB (Telegram 50 MB, Bluesky 100 MB).
- A custom video cover is an uploaded image passed as `coverImageKey`, on Instagram Reels, Facebook Reels, Pinterest video pins and TikTok videos.

## Settings per network

Settings go in `controls`. One `create_posts` call shares its `controls` across every post in it, so put posts that need different settings, such as an Instagram Reel and an Instagram feed post, or two Threads topics, in separate calls. Not every setting is listed here; `create_posts` names them all in `controls`.

- **Pinterest**: `pinterestBoardId` is required to schedule (a draft can go without it). It is a board's `boardId` from `list_pinterest_boards`, not the account id. `pinterestLink` sets where the pin leads.
- **Google Business Profile**: `gbpLocationId` is required to schedule (a draft can go without it). It is the `locationId` from `list_gbp_locations`. `gbpTopicType` is STANDARD, EVENT or OFFER; EVENT and OFFER need `gbpEventTitle` (up to 58) and `gbpEventStartDate` / `gbpEventEndDate`. A call-to-action button takes `gbpCallToActionType` (BOOK, ORDER, LEARN_MORE, SIGN_UP, CALL or SHOP) and `gbpCallToActionUrl` (not needed for CALL, ignored on OFFER). Offers can carry `gbpOfferCouponCode`, `gbpOfferRedeemUrl` and `gbpOfferTerms`.
- **YouTube**: `youtubeTitle`, `youtubePrivacy` (PUBLIC, PRIVATE or UNLISTED), `youtubeIsShort` (on by default), `youtubeTags`, `youtubeMadeForKids`, and `youtubePlaylistId`, which is the `playlistId` from `list_youtube_playlists`. A custom thumbnail is an uploaded JPEG or PNG image passed as `youtubeThumbnailKey` (up to 10 MB, at least 640 pixels wide, 16:9 at 1280x720 or larger). `youtubeLanguage` is the video's language as a BCP-47 code, such as en, en-GB or pt-BR; it sets both the language spoken and the title and description language.
- **YouTube captions**: an uploaded .srt or .vtt file passed as `youtubeCaptionKey` becomes the video's caption track, in the language set by `youtubeLanguage`, which it needs. It must be a timed SRT or WebVTT file (each caption with its start and end time) in plain UTF-8, up to 10 MB; a transcript without timings is refused when you create the post. If adding the captions fails, the video still publishes, without them. One call takes one caption file, so each video with its own caption file goes in its own call.
- **Instagram**: `instagramPublishType` is TIMELINE, STORY or REEL. `instagramTrialReelStrategy` (MANUAL or SS_PERFORMANCE) makes a Reel a trial reel shown first to non-followers; it needs REEL and can't be combined with `instagramCollaborators`. Music for a Reel comes from `list_instagram_audio`, searched with the account the Reel goes to: pass the track's `audioId` as `instagramAudioId`, with its title and artist in `instagramAudioLabel`. Only a single video sent as REEL or TIMELINE can carry it: a Story, a carousel or an image among the call's Instagram posts is refused, which fails the whole `create_posts` call, so give each track its own call. `instagramAudioVolume` and `instagramVideoVolume` (1 to 100, or 100 when left out) set the music and the video's own sound, which can't be muted. The track can't be changed after publishing, so name it in the preview. The error `instagramMusic.requiresReconnect` means the account needs a one-time reconnect: in PostFast, or through a link from `generate_connect_link` with `platforms` set to INSTAGRAM, signing in with the same account. It keeps its `id`, so the same `socialMediaId` works afterwards. The steps are at https://help.postfa.st/instagram/connect-your-instagram-account.
- **Facebook**: `facebookContentType` is POST, REEL or STORY. `facebookTargetCountries` limits who sees a feed post to up to 25 countries (two-letter codes); it doesn't apply to Reels or Stories.
- **TikTok**: `tiktokTitle` titles a photo post (up to 90). A sound from `list_tiktok_sounds` goes in `tiktokMusicSoundId`, with its label in `tiktokMusicSoundName`; it works on photo and video posts, not together with `tiktokAutoAddMusic`, and not on a post sent as a TikTok draft (`tiktokIsDraft`). `tiktokAllowComments`, `tiktokAllowDuet` and `tiktokAllowStitch` switch those features. `tiktokPrivacy` is deprecated: don't rely on it to choose who sees a post. To post privately, send a draft (`tiktokIsDraft`); it is finished in the TikTok app, where its audience is picked. TikTok drops the caption, hashtags and post settings of a video draft, so they are added there; a photo draft keeps its title and caption.
- **Threads**: `threadsTopicTag` sets the post's topic: one topic, 1 to 50 characters, with no `.` or `&`. It takes precedence over a #hashtag in the text, which then stays plain text.
- **LinkedIn**: a document (a PDF, Word or PowerPoint file, up to 60 MB) is an uploaded file passed as `linkedinAttachmentKey`, with its title in `linkedinAttachmentTitle`; without a title the post shows "Document". LinkedIn shows it as pages readers swipe through. A post with a document can't also carry images or a video: one with both fails to publish. The document goes on every LinkedIn post in the call, so a LinkedIn post with other media or another document needs its own call.
- **X**: `xRetweetUrl` reposts an existing post; the text and media of the new post are ignored.
- **Place tags**: find the place with `search_places`. Its id works as `facebookPlaceId` (Facebook feed posts only, not Reels, Stories or videos) and as `instagramLocationId` (Instagram posts with a single image or video, not carousels).
- **First comment**: `firstComment` is posted shortly after the post goes out, on X, Instagram, Facebook, YouTube, Threads and TikTok (up to 1,200 on TikTok). On YouTube the video must be public or unlisted (`youtubePrivacy` PUBLIC, the default, or UNLISTED): a private video with a first comment is refused, which fails the whole `create_posts` call.
- **AI-generated media**: set `instagramIsAiGenerated`, `youtubeContainsSyntheticMedia`, `tiktokIsAigc` or `facebookIsAiGenerated` when the image or video was made with AI. On Facebook the label goes only on Reels and video Stories: a feed post or a photo Story with it is refused, which fails the whole `create_posts` call, so put those in a separate call without it. These labels can only be set when the post is created, so ask before you create it.

## Accounts

- Only an account whose `connectionStatus` is CONNECTED publishes. Scheduling to a DISABLED account is rejected; a draft is still allowed.
- The board, playlist and location lists take the account's `socialMediaId`. Pass the network's own id from the result (`boardId`, `playlistId` or `locationId`) in `controls`, never the item's internal `id`.
