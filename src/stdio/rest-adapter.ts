import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import type {
  AnalyticsArgs,
  ApprovePostsArgs,
  AssignInboxConversationArgs,
  BackendPort,
  ConnectLinkArgs,
  CreatePostsArgs,
  CreateWebhookEndpointArgs,
  FollowerHistoryArgs,
  InboxReplyArgs,
  ListInboxConversationsArgs,
  ListInboxItemsArgs,
  ListInstagramAudioArgs,
  ListPostsArgs,
  ListTikTokSoundsArgs,
  ListWebhookDeliveriesArgs,
  LocalUploadResult,
  SetInboxConversationStatusArgs,
  SetInboxItemStateArgs,
  TestWebhookEndpointArgs,
  UpdatePostArgs,
  UpdateWebhookEndpointArgs,
  UploadUrlsArgs,
} from '../core/backend-port.js';
import { uploadTypeFor } from '../core/shared.js';
import type { SignedUploadUrl, UploadType } from '../core/types.js';

const DEFAULT_BASE_URL = 'https://api.postfa.st';

const MIME_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.srt': 'application/x-subrip',
  '.vtt': 'text/vtt',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

function detectContentType(filePath: string): { contentType: string; type: UploadType } {
  const ext = extname(filePath).toLowerCase();
  const contentType = MIME_MAP[ext];
  const type = contentType && uploadTypeFor(contentType);
  if (!type) {
    throw new Error(
      `Unsupported file extension "${ext}". Supported: ${Object.keys(MIME_MAP).join(', ')}`,
    );
  }
  return { contentType, type };
}

/** What the stdio server prints, on one line, when it starts without a key. */
export const MISSING_API_KEY_MESSAGE =
  'POSTFAST_API_KEY is not set. Get a key in PostFast: open API in the sidebar and click Generate API Key. New to PostFast? Start the 7-day free trial at https://app.postfa.st';

/** True when the environment holds a usable POSTFAST_API_KEY. */
export function hasApiKey(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.POSTFAST_API_KEY?.trim());
}

/** The stdio bin's BackendPort: the public PostFast REST API over pf-api-key. */
export class RestAdapter implements BackendPort {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.POSTFAST_API_KEY ?? '';
    this.baseUrl = (process.env.POSTFAST_API_URL ?? DEFAULT_BASE_URL).replace(
      /\/$/,
      '',
    );

    if (!hasApiKey()) {
      throw new Error(MISSING_API_KEY_MESSAGE);
    }
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, string | undefined>,
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') {
          url.searchParams.set(key, value);
        }
      }
    }

    const headers: Record<string, string> = {
      'pf-api-key': this.apiKey,
      'Content-Type': 'application/json',
    };

    const response = await fetch(url.toString(), {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const text = await response.text();
      let message: string;

      try {
        const json = JSON.parse(text);
        message = json.message ?? json.error ?? text;
        // The API's `message` is often a code (media.invalidMedia); the reason is in `description`.
        if (typeof json.description === 'string' && json.description && json.description !== message) {
          message += ` — ${json.description}`;
        }
      } catch {
        message = text;
      }

      // A 429 carries the seconds to wait; pass them on so the caller backs off.
      const retryAfter = response.headers.get('retry-after');
      if (response.status === 429 && retryAfter && /^\d+$/.test(retryAfter)) {
        message += ` Retry after ${retryAfter}s.`;
      }

      throw new Error(`PostFast API error (${response.status}): ${message}`);
    }

    const text = await response.text();
    if (!text) return undefined as T;

    return JSON.parse(text) as T;
  }

  private get<T>(path: string, query?: Record<string, string | undefined>): Promise<T> {
    return this.request<T>('GET', path, undefined, query);
  }

  private post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  listWorkspaces(): Promise<unknown> {
    throw new Error('list_workspaces is not available over the public REST API.');
  }

  listAccounts(): Promise<unknown> {
    return this.get('/social-media/my-social-accounts');
  }

  getFollowerHistory(args: FollowerHistoryArgs): Promise<unknown> {
    return this.get(`/social-media/${args.socialMediaId}/follower-history`, {
      from: args.from,
      to: args.to,
    });
  }

  listPinterestBoards(socialMediaId: string): Promise<unknown> {
    return this.get(`/social-media/${socialMediaId}/pinterest-boards`);
  }

  listYoutubePlaylists(socialMediaId: string): Promise<unknown> {
    return this.get(`/social-media/${socialMediaId}/youtube-playlists`);
  }

  listGbpLocations(socialMediaId: string): Promise<unknown> {
    return this.get(`/social-media/${socialMediaId}/gbp-locations`);
  }

  searchPlaces(query: string): Promise<unknown> {
    return this.get('/social-media/search-places', { q: query });
  }

  generateConnectLink(args: ConnectLinkArgs): Promise<unknown> {
    return this.post('/social-media/connect-link', {
      expiryDays: args.expiryDays,
      sendEmail: args.sendEmail,
      email: args.email,
      platforms: args.platforms,
      redirectUrl: args.redirectUrl,
      externalId: args.externalId,
      skipConnectPage: args.skipConnectPage,
    });
  }

  listPosts(args: ListPostsArgs): Promise<unknown> {
    return this.get('/social-posts', {
      page: String(args.page),
      limit: String(args.limit),
      ids: args.ids?.join(','),
      socialMediaIds: args.socialMediaIds?.join(','),
      platforms: args.platforms?.join(','),
      statuses: args.statuses?.join(','),
      from: args.from,
      to: args.to,
    });
  }

  createPosts(args: CreatePostsArgs): Promise<unknown> {
    return this.post('/social-posts', {
      posts: args.posts,
      status: args.status,
      approvalStatus: args.approvalStatus,
      controls: args.controls,
    });
  }

  approvePosts(_args: ApprovePostsArgs): Promise<unknown> {
    throw new Error('approve_posts is not available over the public REST API.');
  }

  deletePost(id: string): Promise<unknown> {
    return this.request('DELETE', `/social-posts/${id}`);
  }

  deletePosts(ids: string[]): Promise<unknown> {
    return this.post('/social-posts/bulk-delete', { ids });
  }

  // JSON leaves out the fields that were not given; the API keeps those and the nulls.
  updatePost(args: UpdatePostArgs): Promise<unknown> {
    return this.request('PATCH', `/social-posts/${args.id}`, {
      content: args.content,
      firstComment: args.firstComment,
      mediaItems: args.mediaItems,
      scheduledAt: args.scheduledAt,
      controls: args.controls,
    });
  }

  getPostAnalytics(args: AnalyticsArgs): Promise<unknown> {
    return this.get('/social-posts/analytics', {
      startDate: args.startDate,
      endDate: args.endDate,
      platforms: args.platforms?.join(','),
      socialMediaIds: args.socialMediaIds?.join(','),
    });
  }

  getUploadUrls(args: UploadUrlsArgs): Promise<unknown> {
    return this.post('/file/get-signed-upload-urls', {
      contentType: args.contentType,
      count: args.count,
    });
  }

  async uploadLocalFile(filePath: string): Promise<LocalUploadResult> {
    const { contentType, type } = detectContentType(filePath);

    const [uploadUrl] = await this.post<SignedUploadUrl[]>(
      '/file/get-signed-upload-urls',
      { contentType, count: 1 },
    );

    const fileBuffer = await readFile(filePath);

    const uploadResponse = await fetch(uploadUrl.signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: fileBuffer,
    });

    if (!uploadResponse.ok) {
      throw new Error(
        `Upload failed (${uploadResponse.status}): ${await uploadResponse.text()}`,
      );
    }

    return { key: uploadUrl.key, type, contentType };
  }

  uploadFromUrl(): Promise<unknown> {
    throw new Error('upload_from_url is only available on the hosted PostFast MCP server.');
  }

  uploadMedia(): Promise<unknown> {
    throw new Error(
      'Conversation-media upload is only available on the hosted PostFast MCP server.',
    );
  }

  listTikTokSounds(args: ListTikTokSoundsArgs): Promise<unknown> {
    return this.get(`/social-media/${args.socialMediaId}/tiktok-sounds`, {
      genre: args.genre,
      countryCode: args.countryCode,
      dateRange: args.dateRange,
    });
  }

  listInstagramAudio(args: ListInstagramAudioArgs): Promise<unknown> {
    return this.get(`/social-media/${args.socialMediaId}/instagram-audio`, {
      query: args.query,
      audioType: args.audioType,
    });
  }

  listInboxConversations(args: ListInboxConversationsArgs): Promise<unknown> {
    return this.get('/social-inbox/conversations', {
      page: String(args.page),
      limit: String(args.limit),
      platforms: args.platforms?.join(','),
      socialMediaIds: args.socialMediaIds?.join(','),
      statuses: args.statuses?.join(','),
      unreadOnly: args.unreadOnly === undefined ? undefined : String(args.unreadOnly),
      assignedToUserId: args.assignedToUserId,
    });
  }

  getInboxConversation(id: string): Promise<unknown> {
    return this.get(`/social-inbox/conversations/${id}`);
  }

  listInboxItems(args: ListInboxItemsArgs): Promise<unknown> {
    return this.get(`/social-inbox/conversations/${args.conversationId}/items`, {
      page: String(args.page),
      limit: String(args.limit),
      order: args.order,
    });
  }

  getInboxUnreadCount(): Promise<unknown> {
    return this.get('/social-inbox/unread-count');
  }

  replyToInboxItem(args: InboxReplyArgs): Promise<unknown> {
    return this.post(`/social-inbox/items/${args.itemId}/reply`, {
      text: args.text,
    });
  }

  sendInboxPrivateReply(args: InboxReplyArgs): Promise<unknown> {
    return this.post(`/social-inbox/items/${args.itemId}/private-reply`, {
      text: args.text,
    });
  }

  setInboxItemState(args: SetInboxItemStateArgs): Promise<unknown> {
    return this.post(`/social-inbox/items/${args.itemId}/state`, {
      action: args.action,
    });
  }

  markInboxConversationRead(conversationId: string): Promise<unknown> {
    return this.post(`/social-inbox/conversations/${conversationId}/read`);
  }

  setInboxConversationStatus(args: SetInboxConversationStatusArgs): Promise<unknown> {
    return this.post(`/social-inbox/conversations/${args.conversationId}/status`, {
      status: args.status,
    });
  }

  assignInboxConversation(args: AssignInboxConversationArgs): Promise<unknown> {
    return this.post(`/social-inbox/conversations/${args.conversationId}/assign`, {
      assigneeUserId: args.assigneeUserId,
    });
  }

  listWebhookEndpoints(): Promise<unknown> {
    return this.get('/webhook-endpoints');
  }

  getWebhookEndpoint(id: string): Promise<unknown> {
    return this.get(`/webhook-endpoints/${id}`);
  }

  createWebhookEndpoint(args: CreateWebhookEndpointArgs): Promise<unknown> {
    return this.post('/webhook-endpoints', {
      url: args.url,
      events: args.events,
      description: args.description,
    });
  }

  // JSON leaves out the fields that were not given (they keep their value) and
  // keeps description: null, which removes the description.
  updateWebhookEndpoint(args: UpdateWebhookEndpointArgs): Promise<unknown> {
    return this.request('PATCH', `/webhook-endpoints/${args.id}`, {
      url: args.url,
      events: args.events,
      description: args.description,
      active: args.active,
    });
  }

  // The API answers 204 with no body; return what the hosted server returns.
  async deleteWebhookEndpoint(id: string): Promise<{ ok: true }> {
    await this.request('DELETE', `/webhook-endpoints/${id}`);
    return { ok: true };
  }

  testWebhookEndpoint(args: TestWebhookEndpointArgs): Promise<unknown> {
    return this.post(`/webhook-endpoints/${args.id}/test`, {
      sampleEvent: args.sampleEvent,
    });
  }

  listWebhookDeliveries(args: ListWebhookDeliveriesArgs): Promise<unknown> {
    const param = (value: number | boolean | undefined) =>
      value === undefined ? undefined : String(value);
    return this.get(`/webhook-endpoints/${args.endpointId}/deliveries`, {
      page: param(args.page),
      limit: param(args.limit),
      getCount: param(args.getCount),
    });
  }
}
