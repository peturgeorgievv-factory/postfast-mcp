import { z } from 'zod';
import type { ListInstagramAudioArgs } from '../backend-port.js';
import type { ToolDef } from '../tool-def.js';

export const instagramTools: ToolDef[] = [
  {
    name: 'list_instagram_audio',
    binding: 'both',
    title: 'List Instagram Audio',
    description:
      "List music, or creators' original sounds, that can be added to an Instagram Reel on a connected Instagram account. Without query it returns what is trending; with query it searches by title or artist. Each item has audioId and audioType and, when Instagram gives them, title, artist, duration in seconds, thumbnailUrl, previewLink (the track's page on Instagram) and previewUrl (an audio file). A previewUrl expires within about a day and a half, so fetch a fresh list instead of storing it. Pass an audioId to create_posts as controls.instagramAudioId, with 'Title · Artist' in controls.instagramAudioLabel. Music goes only on Reels: a single video with instagramPublishType REEL or TIMELINE. What Instagram offers can differ between accounts and from the Instagram app, so search with the account you will post to. If this tool or create_posts answers instagramMusic.requiresReconnect, the account needs a one-time reconnect: in PostFast, or through a connect link for INSTAGRAM (generate_connect_link), signing in with the same account. It keeps its id, so the same socialMediaId works afterwards.",
    inputSchema: {
      socialMediaId: z.uuid().describe('Instagram account id (from list_accounts)'),
      query: z
        .string()
        .max(100)
        .optional()
        .describe('Title or artist to search for (max 100 chars). Omit for what is trending.'),
      audioType: z
        .enum(['MUSIC', 'ORIGINAL_SOUND'])
        .optional()
        .describe(
          "MUSIC (default), or ORIGINAL_SOUND for creators' original sounds, where artist is the creator's username.",
        ),
    },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
    scopes: ['accounts:read'],
    portMethod: 'listInstagramAudio',
    run: (port, args, workspaceId) =>
      port.listInstagramAudio!(args as unknown as ListInstagramAudioArgs, workspaceId),
  },
];
