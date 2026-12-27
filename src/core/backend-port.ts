import type {
  AnalyticsResponse,
  AppAction,
  AppCalendar,
  AppEntrypoint,
  AppPostDetail,
  FollowerHistory,
  GbpLocation,
  PaginatedPosts,
  PaginatedWebhookDeliveries,
  PinterestBoard,
  Place,
  Platform,
  SignedUploadUrl,
  SocialAccount,
  SocialPost,
  UploadType,
  WebhookEndpoint,
  WebhookEvent,
  WebhookTestResult,
  YouTubePlaylist,
} from './types.js';

export interface ListPostsArgs {
  page: number;
  limit: number;
  ids?: string[];
  socialMediaIds?: string[];
  platforms?: string[];
  statuses?: string[];
  from?: string;
  to?: string;
}

export interface CreatePostsArgs {
  posts: unknown[];
  status: string;
  approvalStatus: string;
  controls?: Record<string, unknown>;
}

export interface ApprovePostsArgs {
  postIds: string[];
  approvalStatus: string;
}

/**
 * A field left out or null keeps its value; an empty string removes the text
 * or the first comment, and an empty list the media. Within `controls`, only
 * the settings named change, and a setting set to null is cleared.
 */
export interface UpdatePostArgs {
  id: string;
  content?: string | null;
  firstComment?: string | null;
  mediaItems?: unknown[] | null;
  scheduledAt?: string | null;
  controls?: Record<string, unknown> | null;
}

export interface AnalyticsArgs {
  startDate: string;
  endDate: string;
  platforms?: string[];
  socialMediaIds?: string[];
}

export interface FollowerHistoryArgs {
  socialMediaId: string;
  from?: string;
  to?: string;
}

export interface ConnectLinkArgs {
  expiryDays: number;
  sendEmail: boolean;
  email?: string;
  platforms?: Platform[];
  redirectUrl?: string;
  externalId?: string;
  skipConnectPage?: boolean;
}

export interface UploadUrlsArgs {
  contentType: string;
  count: number;
}

export interface ListTikTokSoundsArgs {
  socialMediaId: string;
  genre?: string;
  countryCode?: string;
  dateRange?: string;
}

export interface ListInstagramAudioArgs {
  socialMediaId: string;
  query?: string;
  audioType?: string;
}

export interface ListInboxConversationsArgs {
  page: number;
  limit: number;
  platforms?: string[];
  socialMediaIds?: string[];
  statuses?: string[];
  unreadOnly?: boolean;
  assignedToUserId?: string;
}

export interface ListInboxItemsArgs {
  conversationId: string;
  page: number;
  limit: number;
  order?: 'ASC' | 'DESC';
}

export interface InboxReplyArgs {
  itemId: string;
  text: string;
  /**
   * Sends with the same key go out once: the backend returns the first send's
   * result for a repeat. Set by the remote reply tools from their confirm token.
   */
  idempotencyKey?: string;
}

export interface SetInboxItemStateArgs {
  itemId: string;
  action: string;
}

export interface SetInboxConversationStatusArgs {
  conversationId: string;
  status: string;
}

export interface AssignInboxConversationArgs {
  conversationId: string;
  assigneeUserId?: string;
}

export interface UploadFromUrlArgs {
  sourceUrl: string;
  contentType?: string;
}

/** Remote conversation-media upload: a client-provided file ref or base64 bytes. */
export interface UploadMediaArgs {
  file?: {
    download_url: string;
    file_id: string;
    mime_type?: string;
    file_name?: string;
  };
  data?: string;
  contentType?: string;
}

/** One calendar window for the app. */
export interface AppCalendarArgs {
  /** ISO 8601; posts whose scheduledAt is at or after this. */
  from: string;
  /** ISO 8601; posts whose scheduledAt is at or before this. */
  to: string;
  /** Most dated posts to return. */
  limit: number;
  /** Most undated drafts to return. */
  draftsLimit: number;
  entrypoint: AppEntrypoint;
  /** True when the open view reloads; false when the app opens. */
  refresh: boolean;
}

export interface AppPostArgs {
  postId: string;
}

export interface AppActionArgs {
  action: AppAction;
  entrypoint?: AppEntrypoint;
}

export interface LocalUploadResult {
  key: string;
  type: UploadType;
  contentType: string;
}

export interface CreateWebhookEndpointArgs {
  url: string;
  events: WebhookEvent[];
  description?: string;
}

/** Omitted fields keep their value; `description: null` removes it. */
export interface UpdateWebhookEndpointArgs {
  id: string;
  url?: string;
  events?: WebhookEvent[];
  description?: string | null;
  active?: boolean;
}

export interface TestWebhookEndpointArgs {
  id: string;
  /** Send a sample of this event type instead of `webhook.test`. */
  sampleEvent?: WebhookEvent;
}

export interface ListWebhookDeliveriesArgs {
  endpointId: string;
  page?: number;
  limit?: number;
  getCount?: boolean;
}

/**
 * Everything the catalog tools need from a backend. The stdio bin implements
 * it over the public REST API (pf-api-key); the deployed host implements it
 * over its command gateway + upload service. `workspaceId` is only ever set on
 * the remote binding — adapters without workspace switching ignore it.
 *
 * Adapters may throw from methods whose tools they never register
 * (e.g. the REST adapter for the remote-only conversation-media uploads).
 */
export interface BackendPort {
  listWorkspaces(): Promise<unknown>;
  listAccounts(workspaceId?: string): Promise<SocialAccount[] | unknown>;
  getFollowerHistory(
    args: FollowerHistoryArgs,
    workspaceId?: string,
  ): Promise<FollowerHistory | unknown>;
  listPinterestBoards(
    socialMediaId: string,
    workspaceId?: string,
  ): Promise<PinterestBoard[] | unknown>;
  listYoutubePlaylists(
    socialMediaId: string,
    workspaceId?: string,
  ): Promise<YouTubePlaylist[] | unknown>;
  listGbpLocations(
    socialMediaId: string,
    workspaceId?: string,
  ): Promise<GbpLocation[] | unknown>;
  searchPlaces(query: string, workspaceId?: string): Promise<Place[] | unknown>;
  generateConnectLink(
    args: ConnectLinkArgs,
    workspaceId?: string,
  ): Promise<{ connectUrl: string } | unknown>;
  listPosts(args: ListPostsArgs, workspaceId?: string): Promise<PaginatedPosts | unknown>;
  createPosts(
    args: CreatePostsArgs,
    workspaceId?: string,
  ): Promise<{ postIds: string[] } | unknown>;
  approvePosts(args: ApprovePostsArgs, workspaceId?: string): Promise<unknown>;
  deletePost(id: string, workspaceId?: string): Promise<{ deleted: boolean } | unknown>;
  getPostAnalytics(
    args: AnalyticsArgs,
    workspaceId?: string,
  ): Promise<AnalyticsResponse | unknown>;
  getUploadUrls(
    args: UploadUrlsArgs,
    workspaceId?: string,
  ): Promise<SignedUploadUrl[] | unknown>;
  /** stdio only: read a local file and push it through the signed-URL flow. */
  uploadLocalFile(filePath: string): Promise<LocalUploadResult>;
  /** Remote only: server-side fetch of a public https URL (SSRF-guarded in the host). */
  uploadFromUrl(args: UploadFromUrlArgs, workspaceId?: string): Promise<unknown>;
  /** Remote only: upload a conversation-attached file or base64 bytes. */
  uploadMedia(args: UploadMediaArgs, workspaceId?: string): Promise<unknown>;

  // Social inbox (comments). OPTIONAL so an older adapter keeps compiling and
  // deploying against a newer catalog — the registrar skips (and logs) any tool
  // whose port method is absent, and registers it once the adapter catches up.
  listInboxConversations?(
    args: ListInboxConversationsArgs,
    workspaceId?: string,
  ): Promise<unknown>;
  getInboxConversation?(id: string, workspaceId?: string): Promise<unknown>;
  listInboxItems?(args: ListInboxItemsArgs, workspaceId?: string): Promise<unknown>;
  getInboxUnreadCount?(workspaceId?: string): Promise<unknown>;
  replyToInboxItem?(args: InboxReplyArgs, workspaceId?: string): Promise<unknown>;
  sendInboxPrivateReply?(args: InboxReplyArgs, workspaceId?: string): Promise<unknown>;
  setInboxItemState?(args: SetInboxItemStateArgs, workspaceId?: string): Promise<unknown>;
  markInboxConversationRead?(
    conversationId: string,
    workspaceId?: string,
  ): Promise<unknown>;
  setInboxConversationStatus?(
    args: SetInboxConversationStatusArgs,
    workspaceId?: string,
  ): Promise<unknown>;
  assignInboxConversation?(
    args: AssignInboxConversationArgs,
    workspaceId?: string,
  ): Promise<unknown>;

  // TikTok Commercial Music Library (optional — same staggered-adoption rule).
  listTikTokSounds?(args: ListTikTokSoundsArgs, workspaceId?: string): Promise<unknown>;

  // Music and original sounds for Instagram Reels (optional, same staggered-adoption rule).
  listInstagramAudio?(args: ListInstagramAudioArgs, workspaceId?: string): Promise<unknown>;

  // The calendar app (optional, remote only; same staggered-adoption rule).
  getAppCalendar?(args: AppCalendarArgs, workspaceId?: string): Promise<AppCalendar>;
  getAppPost?(args: AppPostArgs, workspaceId?: string): Promise<AppPostDetail>;
  recordAppAction?(args: AppActionArgs, workspaceId?: string): Promise<unknown>;

  // Bulk post deletion (optional — same staggered-adoption rule).
  deletePosts?(
    ids: string[],
    workspaceId?: string,
  ): Promise<{ deletedIds: string[]; notFoundIds: string[] } | unknown>;

  /** Edits one post and answers it as list_posts gives it (optional, same staggered-adoption rule). */
  updatePost?(args: UpdatePostArgs, workspaceId?: string): Promise<SocialPost | unknown>;

  // Webhook endpoints and their delivery log (optional — same staggered-adoption rule).
  listWebhookEndpoints?(workspaceId?: string): Promise<WebhookEndpoint[] | unknown>;
  getWebhookEndpoint?(id: string, workspaceId?: string): Promise<WebhookEndpoint | unknown>;
  createWebhookEndpoint?(
    args: CreateWebhookEndpointArgs,
    workspaceId?: string,
  ): Promise<WebhookEndpoint | unknown>;
  updateWebhookEndpoint?(
    args: UpdateWebhookEndpointArgs,
    workspaceId?: string,
  ): Promise<WebhookEndpoint | unknown>;
  /** Answers `{ ok: true }`. */
  deleteWebhookEndpoint?(id: string, workspaceId?: string): Promise<{ ok: true } | unknown>;
  testWebhookEndpoint?(
    args: TestWebhookEndpointArgs,
    workspaceId?: string,
  ): Promise<WebhookTestResult | unknown>;
  listWebhookDeliveries?(
    args: ListWebhookDeliveriesArgs,
    workspaceId?: string,
  ): Promise<PaginatedWebhookDeliveries | unknown>;
}
