import { z } from "zod";

// ── 1. Create Post / Vibe Request Schema ─────────────────────────────────────────
export const CreatePostSchema = z.object({
  content: z.string().max(2000, "Content cannot exceed 2000 characters").optional().default(""),
  mediaUrl: z.string().url().optional().or(z.literal("")),
  imageUrl: z.string().url().optional().or(z.literal("")),
  image: z.string().url().optional().or(z.literal("")),
  mediaType: z.enum(["IMAGE", "VIDEO", "AUDIO", "DOCUMENT"]).optional(),
  tags: z.array(z.string().min(1).max(50)).optional(),
  mood: z.string().max(50).optional(),
  categoryId: z.string().optional(),
  vibeId: z.string().optional(),
  techContext: z.record(z.any()).optional(),
  postType: z.string().optional(),
  poll: z
    .object({
      question: z.string().min(1, "Poll question cannot be empty").max(280),
      options: z
        .array(z.string().min(1, "Option text cannot be empty").max(100))
        .min(2, "Poll must have at least 2 options")
        .max(10, "Poll cannot exceed 10 options"),
      durationHours: z.number().int().positive().max(168).optional().default(24),
      expiresInHours: z.number().int().positive().max(168).optional(),
    })
    .transform((p) => ({
      question: p.question,
      options: p.options,
      durationHours: p.durationHours || p.expiresInHours || 24,
    }))
    .optional(),
  quotedPostId: z.string().optional(),
  communityId: z.string().optional(),
}).refine(
  (data) => {
    const hasContent = Boolean(data.content && data.content.trim().length > 0);
    const hasMedia = Boolean(data.mediaUrl || data.imageUrl || data.image);
    const hasPoll = Boolean(data.poll);
    return hasContent || hasMedia || hasPoll;
  },
  {
    message: "Post content, media, or poll is required",
    path: ["content"],
  }
);

export type CreatePostInput = z.infer<typeof CreatePostSchema>;

// ── 2. Explore / Feed Query Params Schema ───────────────────────────────────────
export const ExplorePostsQuerySchema = z.object({
  cursor: z.string().optional(),
  tag: z.string().optional(),
  category: z.string().optional(),
  vibe: z.string().optional(),
  search: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  communityId: z.string().optional(),
});

export type ExplorePostsQuery = z.infer<typeof ExplorePostsQuerySchema>;

// ── 3. Poll Vote Schema ──────────────────────────────────────────────────────────
export const PollVoteSchema = z.object({
  optionId: z.string().min(1).optional(),
  optionIndex: z.number().int().min(0).max(10).optional(),
}).refine(
  (data) => data.optionId !== undefined || data.optionIndex !== undefined,
  {
    message: "Either optionId or optionIndex is required",
    path: ["optionId"],
  }
);

export type PollVoteInput = z.infer<typeof PollVoteSchema>;
