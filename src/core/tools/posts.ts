import { z } from 'zod';
import type {
  AnalyticsArgs,
  ApprovePostsArgs,
  CreatePostsArgs,
  ListPostsArgs,
  UpdatePostArgs,
} from '../backend-port.js';
import {
  CREATE_APPROVAL_STATUSES,
  CREATE_STATUSES,
  PLATFORMS,
  POST_STATUSES,
  SET_APPROVAL_STATUSES,
  jsonParse,
} from '../shared.js';
import type { Binding, ToolDef } from '../tool-def.js';

/** The upload tools available on each binding, for prose that names them. */
const UPLOAD_TOOLS: Record<Binding, string> = {
  stdio: 'upload_media / get_upload_urls',
  remote: 'upload_from_url / upload_media',
};

/** Where a youtubeCaptionKey comes from on each binding. */
const CAPTION_KEY_SOURCE: Record<Binding, string> = {
  stdio:
    'the key (file/<uuid>.srt or .vtt) that upload_media returns for a local .srt or .vtt file, or that get_upload_urls returns for contentType application/x-subrip (.srt) or text/vtt (.vtt)',
  remote:
    'the media_id (file/<uuid>.srt or .vtt) that upload_media or upload_from_url returns for an .srt or .vtt caption file (contentType application/x-subrip or text/vtt)',
};

/** Where a linkedinAttachmentKey comes from on each binding. */
const DOCUMENT_KEY_SOURCE: Record<Binding, string> = {
  stdio:
    "the key (file/<uuid>.pdf, .doc, .docx, .ppt or .pptx) that upload_media returns for a local document, or that get_upload_urls returns for the document's contentType (e.g. application/pdf)",
  remote:
    'the media_id (file/<uuid>.pdf, .doc, .docx, .ppt or .pptx) that upload_media or upload_from_url returns as type DOCUMENT',
};

const mediaItemSchema = (binding: Binding) =>
  z.object({
    key: z
      .string()
      .describe(`Media key from ${UPLOAD_TOOLS[binding]} (e.g. image/<uuid>.jpg)`),
    type: z.enum(['IMAGE', 'VIDEO']),
    sortOrder: z.number().int().min(0),
    coverImageKey: z
      .string()
      .optional()
      .describe(
        'Media key of a custom cover/thumbnail for video posts. Supported on Instagram Reels, Facebook Reels, Pinterest video pins, and TikTok videos.',
      ),
    coverTimestamp: z
      .string()
      .optional()
      .describe(
        'Video cover timestamp in milliseconds (e.g. "5000" = 5s). Fallback when coverImageKey is also provided.',
      ),
  });

const postItemSchema = (binding: Binding) =>
  z.object({
    content: z
      .string()
      .describe(
        'Post text content. On an Instagram Story, viewers see this text as a caption; an empty string shows none.',
      ),
    firstComment: z
      .string()
      .optional()
      .describe(
        'First comment posted automatically after publishing. Supported on X, Instagram, Facebook, YouTube, Threads, and TikTok (TikTok: max 1,200 chars). On YouTube the video must be public or unlisted (controls.youtubePrivacy PUBLIC, the default, or UNLISTED): a private one with a first comment is refused, which fails the whole request.',
      ),
    mediaItems: z
      .array(mediaItemSchema(binding))
      .optional()
      .describe('Media attachments'),
    scheduledAt: z
      .string()
      .optional()
      .describe('Schedule time (ISO 8601). Required when status is SCHEDULED.'),
    socialMediaId: z.uuid().describe('Target social account id (from list_accounts)'),
  });

/** Platform-specific controls — shared across every post in the batch. */
const controlsSchema = (binding: Binding) =>
  z.object({
    // X/Twitter
    xRetweetUrl: z.string().optional(),
    // TikTok
    tiktokPrivacy: z
      .enum(['PUBLIC', 'MUTUAL_FRIENDS', 'FOLLOWER_OF_CREATOR', 'ONLY_ME'])
      .optional()
      .describe(
        "Deprecated: don't rely on it to choose who sees a post. To post privately, send a draft (tiktokIsDraft: true); its audience is picked when it is finished in the TikTok app.",
      ),
    tiktokIsDraft: z
      .boolean()
      .optional()
      .describe(
        "Sends the post to the account's TikTok inbox as a draft instead of publishing it; it is finished and posted in the TikTok app, where its audience is picked. TikTok drops the caption, hashtags and post settings of a video draft, so they are added when finishing it; a photo draft keeps its title and caption.",
      ),
    tiktokAllowComments: z.boolean().optional(),
    tiktokAllowDuet: z.boolean().optional(),
    tiktokAllowStitch: z.boolean().optional(),
    tiktokBrandOrganic: z.boolean().optional(),
    tiktokBrandContent: z.boolean().optional(),
    tiktokAutoAddMusic: z
      .boolean()
      .optional()
      .describe(
        'Let TikTok add a recommended sound. Photo/carousel posts only (ignored on videos). Mutually exclusive with tiktokMusicSoundId (sending both is rejected).',
      ),
    tiktokIsAigc: z
      .boolean()
      .optional()
      .describe(
        "Declare the post as AI-generated content (videos and photo posts). Instagram's equivalent is instagramIsAiGenerated, YouTube's is youtubeContainsSyntheticMedia, Facebook's is facebookIsAiGenerated (Reels and video Stories only).",
      ),
    tiktokTitle: z
      .string()
      .max(90)
      .optional()
      .describe(
        'Title for TikTok photo posts (max 90 chars; photo posts only). When set, the full post content becomes the description; without it, content auto-splits on the first newline into title + description.',
      ),
    tiktokMusicSoundId: z
      .string()
      .max(128)
      .optional()
      .describe(
        "Commercial Music Library sound id from list_tiktok_sounds. TikTok photo, carousel and video posts. On videos the track plays at 50% volume over the video's original audio at 50%, like the TikTok app; there are no volume or trim controls. Mutually exclusive with tiktokAutoAddMusic (sending both is rejected). Not applied when tiktokIsDraft is true. Omit for no sound.",
      ),
    tiktokMusicSoundName: z
      .string()
      .max(256)
      .optional()
      .describe(
        "Display label for the chosen sound, e.g. 'Ok I Like It — Milky Chance'. Stored for the composer UI only; set it whenever tiktokMusicSoundId is set.",
      ),
    // Instagram
    instagramPostToGrid: z.boolean().optional(),
    instagramPublishType: z.enum(['TIMELINE', 'STORY', 'REEL']).optional(),
    instagramTrialReelStrategy: z
      .enum(['MANUAL', 'SS_PERFORMANCE'])
      .optional()
      .describe(
        'Publish as an Instagram trial reel — shown only to non-followers until it graduates to your followers. MANUAL: you graduate it yourself in the Instagram app. SS_PERFORMANCE: Instagram graduates it automatically if it performs well. Requires instagramPublishType REEL (otherwise rejected with HTTP 400 "instagram.trialReelOnlyForReels") and cannot be combined with instagramCollaborators ("instagram.trialReelNoCollaborators"). Omit for a normal reel.',
      ),
    instagramCollaborators: z.array(z.string()).optional(),
    instagramLocationId: z
      .string()
      .optional()
      .describe(
        'Geotag a single-media IG post — a numeric Facebook Page id with location data from search_places (same id as facebookPlaceId). Image/video/reel/story only, NOT carousels.',
      ),
    instagramLocationName: z
      .string()
      .max(255)
      .optional()
      .describe(
        'Display-only place label from search_places (stored for your portal; never sent to Meta)',
      ),
    instagramIsAiGenerated: z
      .boolean()
      .optional()
      .describe(
        "Adds Instagram's 'AI info' label to the post — set it when the image or video was AI-generated. Applies to images, reels, stories and carousels; on a carousel it labels the whole post, not individual slides. Set at creation only: the label cannot be added or removed after publishing. TikTok's equivalent is tiktokIsAigc, YouTube's is youtubeContainsSyntheticMedia, Facebook's is facebookIsAiGenerated (Reels and video Stories only).",
      ),
    instagramAudioId: z
      .string()
      .regex(/^\d{1,32}$/)
      .optional()
      .describe(
        "Music for an Instagram Reel: an audioId from list_instagram_audio, searched with the account the Reel goes to. Only a single video with instagramPublishType REEL or TIMELINE can carry it. Used only by Instagram posts; applies to every Instagram post in this call, and if any of them is a Story, a carousel or an image, the whole call is refused with HTTP 400 \"instagramMusic.reelsOnly\", so give each track its own create_posts call, with only the Reels that use it. The track plays from its beginning and can't be changed after publishing. If Instagram no longer offers it to the account when the post is due, the post fails instead of publishing without music. Omit for no music.",
      ),
    instagramAudioLabel: z
      .string()
      .max(256)
      .optional()
      .describe(
        "Display label for the track, e.g. 'Birthday Wish · Shuba'. Shown in PostFast only, never sent to Instagram; set it whenever instagramAudioId is set.",
      ),
    instagramAudioVolume: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe('Volume of the added music, 1 to 100. Omit for 100. Used only with instagramAudioId.'),
    instagramVideoVolume: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe(
        "Volume of the video's own sound under the music, 1 to 100. Omit for 100; 1 is the quietest, since the video's sound can't be muted. Used only with instagramAudioId.",
      ),
    // YouTube
    youtubePrivacy: z.enum(['PUBLIC', 'PRIVATE', 'UNLISTED']).optional(),
    youtubeTags: z.array(z.string()).optional(),
    youtubeCategoryId: z.string().optional(),
    youtubeIsShort: z.boolean().optional(),
    youtubeMadeForKids: z.boolean().optional(),
    youtubeContainsSyntheticMedia: z
      .boolean()
      .optional()
      .describe(
        "Discloses that the video contains realistic altered or synthetic (AI) content. Sent to YouTube only when true. Set at creation only. Instagram's equivalent is instagramIsAiGenerated, TikTok's is tiktokIsAigc, Facebook's is facebookIsAiGenerated (Reels and video Stories only).",
      ),
    youtubeTitle: z.string().optional(),
    youtubePlaylistId: z
      .string()
      .optional()
      .describe('YouTube playlist id — the playlistId field from list_youtube_playlists'),
    youtubeThumbnailKey: z
      .string()
      .optional()
      .describe(
        'Media key for a custom YouTube thumbnail (JPEG or PNG image, up to 10 MB, at least 640 px wide, 16:9 (1280x720 or larger))',
      ),
    youtubeLanguage: z
      .string()
      .max(35)
      .optional()
      .describe(
        `The video's language as a BCP-47 code, e.g. en, en-GB, es, es-419, fr, fr-CA, pt-BR or zh-Hans. Sets both YouTube's Video language (what is spoken) and its Title and description language, and is the language of the youtubeCaptionKey captions. An unknown code is rejected with HTTP 400 "youtubeLanguage.invalid". Used only by YouTube posts; applies to every post in this call, so put videos in different languages in separate calls.`,
      ),
    youtubeCaptionKey: z
      .string()
      .optional()
      .describe(
        `Captions for the video: ${CAPTION_KEY_SOURCE[binding]}. Upload the file before this call, and never put its key in mediaItems. It becomes the video's caption track in the language set by youtubeLanguage, which is required with it (otherwise HTTP 400 "youtubeCaptionKey.languageRequired"); one caption track per post. The file must be a timed SRT or WebVTT file (each caption with its start --> end time), plain UTF-8 text, at most 10 MB; a transcript without timings doesn't work. YouTube's automatic captions stay listed separately as "(auto-generated)". If adding the captions fails, the video still publishes, without them. Used only by YouTube posts; applies to every post in this call, so each video with its own caption file needs its own create_posts call.`,
      ),
    // Facebook
    facebookContentType: z.enum(['POST', 'REEL', 'STORY']).optional(),
    facebookCarouselMainLink: z.string().optional(),
    facebookCarouselShowEndCard: z.boolean().optional(),
    facebookReelsCollaborators: z.array(z.string()).optional(),
    facebookTargetCountries: z
      .array(z.string().length(2))
      .max(25)
      .optional()
      .describe(
        'Limit who can see a Facebook FEED post by country — ISO 3166-1 alpha-2 codes (case-insensitive), max 25. Audience gating (hidden from everyone else), feed posts only — not Reels/Stories/video.',
      ),
    facebookPlaceId: z
      .string()
      .optional()
      .describe(
        'Geotag a Facebook FEED post — a numeric Facebook Page id with location data from search_places (same id as instagramLocationId). Feed posts only (text/photo/carousel) — not Reels/Stories/video.',
      ),
    facebookPlaceName: z
      .string()
      .max(255)
      .optional()
      .describe(
        'Display-only place label from search_places (stored for your portal; never sent to Meta)',
      ),
    facebookIsAiGenerated: z
      .boolean()
      .optional()
      .describe(
        "Adds Facebook's 'AI content' label: set it when the video was AI-generated. Facebook Reels and video Stories only (facebookContentType REEL, or STORY with a video). On any other Facebook post it is rejected with HTTP 400 \"facebookIsAiGenerated.contentType.notSupported\", which fails the whole create_posts call, so put Facebook feed posts and photo Stories in a separate call. Set at creation only: the label cannot be added or removed after publishing. Instagram's equivalent is instagramIsAiGenerated, TikTok's is tiktokIsAigc, YouTube's is youtubeContainsSyntheticMedia.",
      ),
    // Google Business Profile
    gbpLocationId: z
      .string()
      .optional()
      .describe('GBP location resource name — the locationId field from list_gbp_locations'),
    gbpTopicType: z.enum(['STANDARD', 'EVENT', 'OFFER']).optional().describe('Post type'),
    gbpCallToActionType: z
      .enum(['BOOK', 'ORDER', 'LEARN_MORE', 'SIGN_UP', 'CALL', 'SHOP'])
      .optional(),
    gbpCallToActionUrl: z
      .string()
      .optional()
      .describe('CTA button URL (not needed for CALL, ignored for OFFER)'),
    gbpEventTitle: z.string().optional().describe('Title for EVENT/OFFER posts (max 58 chars)'),
    gbpEventStartDate: z.string().optional().describe('Start date for EVENT/OFFER (ISO 8601)'),
    gbpEventEndDate: z.string().optional().describe('End date for EVENT/OFFER (ISO 8601)'),
    gbpOfferCouponCode: z.string().optional().describe('Coupon code (OFFER only)'),
    gbpOfferRedeemUrl: z.string().optional().describe('Redemption URL (OFFER only)'),
    gbpOfferTerms: z.string().optional().describe('Terms and conditions (OFFER only)'),
    // Pinterest
    pinterestBoardId: z
      .string()
      .optional()
      .describe(
        "Pinterest board id — the boardId field from list_pinterest_boards (NOT the account's socialMediaId)",
      ),
    pinterestLink: z.string().optional(),
    // LinkedIn
    linkedinAttachmentKey: z
      .string()
      .optional()
      .describe(
        `A document for LinkedIn posts: a PDF, Word or PowerPoint file, at most 60 MB, which LinkedIn shows in the post as pages readers swipe through. Pass ${DOCUMENT_KEY_SOURCE[binding]}. Upload the file before this call, and never put its key in mediaItems. A LinkedIn post has either this document or mediaItems, never both: a post with both fails to publish. Set linkedinAttachmentTitle with it. Used only by LinkedIn posts; applies to every LinkedIn post in this call, so a LinkedIn post with images, a video or a different document needs its own create_posts call.`,
      ),
    linkedinAttachmentTitle: z
      .string()
      .optional()
      .describe(
        'The title shown with the linkedinAttachmentKey document in the LinkedIn post; without one, the post shows the title "Document". Used only with linkedinAttachmentKey.',
      ),
    // Threads
    threadsTopicTag: z
      .string()
      .min(1)
      .max(50)
      .optional()
      .describe(
        "Threads topic for the post: one topic, not a list; 1-50 characters, no '.' or '&'. Takes precedence over a #hashtag in the post content, which then stays plain text. Used only by Threads posts; applies to every post in this call, so use separate calls for different topics. Omit for no topic.",
      ),
  });

/**
 * update_post's controls: create_posts' settings by name. An open object keeps
 * the listed schema small, and a client that fills every listed field with
 * null can't clear settings it never named. The API drops a name it doesn't
 * know without an error, so each name and value is checked against
 * create_posts' own field here; null clears a setting and skips the check.
 */
const controlsChangeSchema = (binding: Binding) => {
  const fields: Record<string, z.ZodType> = controlsSchema(binding).shape;
  return z.looseObject({}).superRefine((controls, ctx) => {
    for (const [name, value] of Object.entries(controls)) {
      const field = fields[name];
      if (!field) {
        ctx.addIssue({ code: 'custom', path: [name], message: `${name} is not one of create_posts' controls` });
      } else if (value !== null) {
        for (const issue of field.safeParse(value).error?.issues ?? []) {
          ctx.addIssue({ code: 'custom', path: [name, ...issue.path], message: issue.message });
        }
      }
    }
  });
};

const UPDATE_POST =
  "Edit or reschedule one post that hasn't gone out: change its text, first comment, media, time or settings, instead of deleting it and creating it again. Works on DRAFT, SCHEDULED and FAILED posts; a post that is publishing right now (PROCESSING) or PUBLISHED can't be changed (HTTP 403), and an id that isn't in this workspace gives HTTP 404. Send only what changes: a field left out or null keeps its value, an empty string removes the text or the first comment, and an empty mediaItems list removes the media. mediaItems replaces the whole list, so to add, remove or reorder an item send the complete new list. controls changes only the settings it names, with the names and values of create_posts' controls; a setting set to null is cleared. To reschedule, send only scheduledAt. On a DRAFT or FAILED post a scheduledAt puts the post in the schedule (SCHEDULED), which is also how a FAILED post is retried; without one, a FAILED post stays FAILED. The account, the status and the approval can't be changed here: to post it on another account, create it there with create_posts. The edited post must still meet create_posts' rules, such as required media, character limits and a connected account for a new time, and a post that breaks one is refused with the same HTTP 400 codes as create_posts. Returns the updated post, as list_posts gives it. Before calling, show the user the post (account, time, first line) with its current values and the new ones.";

/** What the unchanged approval means on each binding. */
const UPDATE_POST_APPROVAL: Record<Binding, string> = {
  stdio:
    " The approval doesn't change (approvalStatus in list_posts): an APPROVED post goes out with the edit at its time, and a post held for approval stays held for review in PostFast.",
  remote:
    " The approval doesn't change (approvalStatus in list_posts). A post held for approval still goes out only through approve_posts, after the user's yes to it as it now stands. An APPROVED post goes out with the edit at its time, without another approval, so for an APPROVED post call this only after they say yes in the conversation.",
};

export const postTools: ToolDef[] = [
  {
    name: 'list_posts',
    binding: 'both',
    title: 'List Posts',
    description:
      'List social media posts with optional filters for specific IDs, accounts, platform, status, and date range. Failed or missed posts carry a lastError { message, code }; codes include MISSED_DISCONNECTED (the account was disconnected when the post was due: reconnect, then retry it with update_post and a new scheduledAt) and MISSED_NOT_PUBLISHED (passed its scheduled time plus a 2h grace window without publishing). A published post\'s publishWarnings [{ step, code, message }] has one entry for each part of it that didn\'t go through (step FIRST_COMMENT, THUMBNAIL, CAPTIONS or PLAYLIST), with a message ready to show the user, and is [] when there is none; the post itself stays PUBLISHED. CAPTIONS and PLAYLIST entries are there when the post publishes, while FIRST_COMMENT and THUMBNAIL ones come later, usually within minutes, so read recent posts again later. Each post also carries platform (as in list_accounts; null when the post\'s account has since been removed from PostFast) and controls { threadsTopicTag, instagramPublishType, facebookContentType, tiktokIsDraft, youtubePrivacy }, each null when unset. Only the field for the post\'s own platform is meaningful: posts created through the API store every platform\'s defaults, so the other fields can be non-null.',
    inputSchema: {
      page: z.number().int().min(0).default(0).describe('Page number (0-based)'),
      limit: z
        .number()
        .int()
        .min(1)
        .max(50)
        .default(20)
        .describe('Posts per page (max 50)'),
      ids: z
        .array(z.uuid())
        .max(100)
        .optional()
        .describe('Fetch only these post ids (workspace-scoped; max 100; AND-ed with other filters)'),
      socialMediaIds: z
        .array(z.uuid())
        .max(100)
        .optional()
        .describe('Only posts on these accounts (ids from list_accounts; max 100; AND-ed with other filters)'),
      platforms: z.array(z.enum(PLATFORMS)).optional().describe('Filter by platforms'),
      statuses: z
        .array(z.enum(POST_STATUSES))
        .optional()
        .describe('Filter by post statuses'),
      from: z
        .string()
        .optional()
        .describe('Start date filter (ISO 8601, e.g. 2026-01-01T00:00:00.000Z)'),
      to: z
        .string()
        .optional()
        .describe('End date filter (ISO 8601, e.g. 2026-01-31T23:59:59.999Z)'),
    },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    scopes: ['posts:read'],
    run: (port, args, workspaceId) =>
      port.listPosts(args as unknown as ListPostsArgs, workspaceId),
  },
  {
    name: 'create_posts',
    binding: 'both',
    title: 'Create Posts',
    description: (binding) =>
      (binding === 'remote'
        ? 'Create social media posts (batch up to 15), held for approval: nothing publishes until approve_posts sets them to APPROVED.'
        : 'Create and schedule social media posts (batch up to 15).') +
      ' Each post targets one social account (socialMediaId from list_accounts). SCHEDULED requires scheduledAt on every post; DRAFT must omit scheduledAt. Scheduling to a disconnected account (connectionStatus DISABLED in list_accounts) is rejected with HTTP 400 "socialMediaDisconnected" — pre-check connectionStatus before calling. Saving as DRAFT to a disconnected account is allowed. TikTok, Instagram, YouTube, and Pinterest require at least one media item EVEN FOR DRAFTS — attach media first (ask the user for an image/video, or generate+upload one, if none was provided). Google Business Profile accepts text-only posts, or one image and no video. A post carries at most 10 media items. Attach media via the key returned by ' +
      `${UPLOAD_TOOLS[binding]}.` +
      ' A Threads post can carry one topic, set with controls.threadsTopicTag; like every control it applies to every post in the call, so put Threads posts with different topics in separate calls.',
    inputSchema: (binding) => ({
      posts: jsonParse(
        z
          .array(postItemSchema(binding))
          .min(1)
          .max(15)
          .describe('Array of posts to create (1-15)'),
      ),
      status: z
        .enum(CREATE_STATUSES)
        .default('SCHEDULED')
        .describe('Post status. SCHEDULED requires scheduledAt on every post.'),
      approvalStatus:
        binding === 'remote'
          ? z
              .enum(['PENDING_APPROVAL'])
              .default('PENDING_APPROVAL')
              .describe(
                'Posts created here are always held for approval. Publish them with approve_posts after the user confirms.',
              )
          : z
              .enum(CREATE_APPROVAL_STATUSES)
              .default('APPROVED')
              .describe('Approval workflow status'),
      controls: jsonParse(
        controlsSchema(binding)
          .optional()
          .describe('Platform-specific controls (shared across all posts in the batch)'),
      ),
    }),
    // destructive on stdio: a SCHEDULED+APPROVED post (both defaults) publishes
    // publicly and cannot be retracted through our API — delete_post removes our
    // row, not the platform post. On the remote binding every post is created
    // held, so the call only writes to PostFast (removable with delete_post);
    // approve_posts is what publishes.
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    remoteAnnotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    scopes: ['posts:write'],
    run: (port, args, workspaceId) =>
      port.createPosts(args as unknown as CreatePostsArgs, workspaceId),
  },
  {
    name: 'approve_posts',
    binding: 'remote',
    title: 'Approve Posts',
    description:
      "Approve posts so they publish at their scheduled time. This is the only way a post created with create_posts goes out, so show the user exactly what will be posted, where and when, and call this only after they say yes in the conversation, even if they asked you to post it. Can also set PENDING_APPROVAL, REJECTED or NEEDS_WORK. If its scheduled time passed more than 2 hours ago, don't approve it as it is. Tell the user, and only if they agree, give it a new time with update_post, then approve it.",
    inputSchema: {
      postIds: z.array(z.uuid()).min(1).describe('Post ids to update'),
      approvalStatus: z.enum(SET_APPROVAL_STATUSES).describe('New approval status'),
    },
    // destructive: APPROVED is the last gate before the scheduler publishes, and a
    // published post cannot be un-published through our API.
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    scopes: ['posts:approve'],
    run: (port, args, workspaceId) =>
      port.approvePosts(args as unknown as ApprovePostsArgs, workspaceId),
  },
  {
    name: 'delete_post',
    binding: 'both',
    title: 'Delete Post',
    description: (binding) =>
      'Delete a social media post by id. This removes the post from PostFast — its record, its schedule, and its stored media. It does NOT delete anything from the social platform: a post that has already published stays live there and must be removed on the platform itself. Deleting a SCHEDULED post that has not published yet does prevent it from publishing.' +
      (binding === 'remote'
        ? " Deleting can't be undone, so show the user which post (account, time, first line) and call this only after they say yes in the conversation."
        : ' The deletion cannot be undone.'),
    inputSchema: {
      id: z.uuid().describe('Post id to delete'),
    },
    // openWorld false: deletes the PostFast record only — no platform call is made.
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    scopes: ['posts:delete'],
    run: (port, args, workspaceId) => port.deletePost(args.id as string, workspaceId),
  },
  {
    name: 'get_post_analytics',
    binding: 'both',
    title: 'Get Post Analytics',
    description:
      'Fetch published posts with their latest performance metrics (impressions, reach, likes, comments, shares). Only returns published posts that have a platform post ID. LinkedIn personal accounts are excluded. Supported: Instagram, Facebook, TikTok, Threads, YouTube, LinkedIn (company pages), Pinterest (Business accounts). Metric counts are returned as strings. Pinterest extras include pin_clicks, outbound_clicks, saves_90d, save_rate_90d (saves are 90-day rolling because Pinterest API does not expose lifetime totals); video pins additionally surface mrc_views, views_10s, avg_watch_time, v50_watch_time, video_starts, quartile_95_views. Video posts also include normalized watch-time on latestMetric: avgWatchTimeSeconds, totalWatchTimeSeconds, videoViews (Facebook, Instagram Reels, YouTube, Pinterest, LinkedIn company pages, TikTok). Instagram posts also include on latestMetric: saveRate (saves / reach as a percentage, rounded to 2 decimals — on IG feed posts, reels, and carousels with metrics) and reelsSkipRate (Instagram Reels only — percentage of viewers who skipped the reel in the first 3 seconds, as reported by Instagram, rounded to 2 decimals; may be absent on low-view reels or until metrics refresh). TikTok also exposes total_time_watched, average_time_watched, and full_video_watched_rate in metric.extras.',
    inputSchema: {
      startDate: z
        .string()
        .describe('Start of date range (ISO 8601, e.g. 2026-01-01T00:00:00.000Z)'),
      endDate: z
        .string()
        .describe('End of date range (ISO 8601, e.g. 2026-01-31T23:59:59.999Z)'),
      platforms: z.array(z.enum(PLATFORMS)).optional().describe('Filter by platforms'),
      socialMediaIds: z
        .array(z.uuid())
        .optional()
        .describe('Filter by specific social media account ids'),
    },
    // openWorld false: reads metrics already synced into our database; no live
    // platform call at request time.
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    scopes: ['analytics:read'],
    run: (port, args, workspaceId) =>
      port.getPostAnalytics(args as unknown as AnalyticsArgs, workspaceId),
  },
];

/**
 * Bulk deletion. Registered after the confirm tools (see tools/index.ts) so the
 * published order of every surface only grows at the end. Carries portMethod,
 * so a host whose adapter predates it skips the tool instead of shipping a
 * broken one.
 */
export const bulkPostTools: ToolDef[] = [
  {
    name: 'delete_posts',
    binding: 'both',
    title: 'Delete Posts',
    description: (binding) =>
      "Delete several social media posts by id in one call (up to 100; use delete_post for a single post). This removes each post from PostFast — its record, its schedule, and its stored media. It does NOT delete anything from the social platform: a post that has already published stays live there and must be removed on the platform itself. Deleting a SCHEDULED post that has not published yet does prevent it from publishing. Returns { deletedIds, notFoundIds }; notFoundIds are the ids that don't exist in this workspace, listed once each." +
      (binding === 'remote'
        ? " Deleting can't be undone, so show the user every post you are about to delete (account, time, first line) and call this only after they say yes in the conversation."
        : ' The deletion cannot be undone.'),
    inputSchema: {
      ids: z.array(z.uuid()).min(1).max(100).describe('Post ids to delete (max 100)'),
    },
    // Same hints as delete_post: PostFast records only, no platform call.
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    scopes: ['posts:delete'],
    portMethod: 'deletePosts',
    run: (port, args, workspaceId) => port.deletePosts!(args.ids as string[], workspaceId),
  },
];

/**
 * Editing a post. Registered after list_instagram_audio (see tools/index.ts),
 * so the published order of every surface only grows at the end; portMethod
 * lets a host whose adapter predates it skip the tool.
 */
export const editPostTools: ToolDef[] = [
  {
    name: 'update_post',
    binding: 'both',
    title: 'Update Post',
    description: (binding) => UPDATE_POST + UPDATE_POST_APPROVAL[binding],
    inputSchema: (binding) => ({
      id: z.uuid().describe('Id of the post to change (from list_posts or create_posts)'),
      content: z
        .string()
        .nullable()
        .optional()
        .describe('New post text. An empty string removes the text.'),
      firstComment: z
        .string()
        .nullable()
        .optional()
        .describe('New first comment, on the networks create_posts names for it. An empty string removes it.'),
      mediaItems: jsonParse(
        z
          .array(mediaItemSchema(binding))
          .nullable()
          .optional()
          .describe('The complete new media list, which replaces the current one. An empty list removes the media.'),
      ),
      scheduledAt: z
        .string()
        .nullable()
        .optional()
        .describe(
          'New time (ISO 8601), in the future and within a year. On a DRAFT or FAILED post it also puts the post in the schedule.',
        ),
      controls: jsonParse(
        controlsChangeSchema(binding)
          .nullable()
          .optional()
          .describe(
            "The settings to change, with the names and values of create_posts' controls. A setting set to null is cleared; settings left out keep their values.",
          ),
      ),
    }),
    // Destructive: it overwrites stored values, which can't be restored.
    // Idempotent: the same edit again leaves the post as it is. Open world: an
    // APPROVED post goes out with the edit at its time.
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: true,
    },
    scopes: ['posts:write'],
    portMethod: 'updatePost',
    run: (port, args, workspaceId) =>
      port.updatePost!(args as unknown as UpdatePostArgs, workspaceId),
  },
];
