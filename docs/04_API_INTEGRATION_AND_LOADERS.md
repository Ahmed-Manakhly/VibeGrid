# VibeGrid Frontend — BFF Architecture & Server Actions Integration

A technical analysis of the Backend-for-Frontend (BFF) layer in VibeGrid, covering Server Actions, error handling standards, revalidation policies, and optimistic UI updates.

---

## 1. Architectural Role of the Next.js BFF

In VibeGrid, the Next.js server runtime acts as an integrated **Backend-for-Frontend (BFF)**. It fulfills two primary architectural responsibilities:

1. **Direct Relational Operations (PostgreSQL via Prisma ORM)**: High-frequency social queries (reading feeds, creating posts, managing follower relations, bookmarking) query PostgreSQL directly on the server without introducing unnecessary network hops through microservices.
2. **Reverse Proxy & Gateway Client**: Cross-cutting platform concerns (verifying RS256 JWT cookies, requesting presigned MinIO S3 upload tickets, emitting real-time WebSocket signals) are mediated through clean client wrappers to `VibeGrid_Services`.

```mermaid
flowchart LR
    Browser["Client Browser"] -->|Server Action Invocation| BFF["Next.js BFF Runtime (Server Actions)"]
    
    subgraph Direct Relational Storage
        BFF -->|Prisma Client| Postgres[("PostgreSQL 16\nFeeds, Posts, Comments, Guilds")]
    end

    subgraph Microservices Cluster
        BFF -->|Verify RS256 JWT| AuthService["Auth Service (:8001)"]
        BFF -->|Presign S3 Ticket| MediaService["Media Service (:8002)"]
    end

    Browser <-->|WebSocket wss://| RealtimeService["Realtime Service (:8005)"]
```

---

## 2. Server Action Error Handling Standards

All mutation operations in `src/actions/` adhere to a uniform functional result contract. Server Actions never throw unhandled exceptions to the client; instead, they return typed status envelopes:

```typescript
// Shared Action Result Contract
export type ActionResult<T = unknown> = 
  | { success: true; data: T; message?: string }
  | { success: false; error: string; code?: string; fieldErrors?: Record<string, string[]> };
```

### Production Example: Creating a Post with Validation (`src/actions/post.action.ts`)

```typescript
'use server';

import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { ActionResult } from '@/types/actions';
import { z } from 'zod';

const CreatePostSchema = z.object({
  content: z.string().min(1, 'Post content cannot be empty').max(5000, 'Content exceeds character limit'),
  mediaUrl: z.string().url().optional().or(z.literal('')),
  guildId: z.string().uuid().optional(),
  tags: z.array(z.string()).max(5, 'Maximum 5 tags permitted').optional()
});

export async function createPostAction(formData: FormData): Promise<ActionResult<{ postId: string }>> {
  try {
    // 1. Authenticate session
    const currentUser = await getAuthenticatedUser();
    if (!currentUser) {
      return {
        success: false,
        code: 'UNAUTHORIZED',
        error: 'You must be logged in to create a post.'
      };
    }

    // 2. Validate input schema
    const rawData = {
      content: formData.get('content'),
      mediaUrl: formData.get('mediaUrl') || undefined,
      guildId: formData.get('guildId') || undefined,
      tags: formData.get('tags') ? JSON.parse(formData.get('tags') as string) : []
    };

    const parseResult = CreatePostSchema.safeParse(rawData);
    if (!parseResult.success) {
      return {
        success: false,
        code: 'VALIDATION_FAILED',
        error: 'Invalid post submission data.',
        fieldErrors: parseResult.error.flatten().fieldErrors
      };
    }

    const { content, mediaUrl, guildId, tags } = parseResult.data;

    // 3. Atomic database write via Prisma
    const post = await prisma.$transaction(async (tx) => {
      // Connect or create tag records
      const tagConnections = tags?.map((tag) => ({
        where: { name: tag.toLowerCase() },
        create: { name: tag.toLowerCase() }
      }));

      return tx.post.create({
        data: {
          content,
          mediaUrl,
          authorId: currentUser.id,
          guildId: guildId || null,
          tags: tagConnections ? { connectOrCreate: tagConnections } : undefined
        }
      });
    });

    // 4. Invalidate relevant server caches
    revalidatePath('/');
    revalidatePath('/explore');
    if (guildId) {
      revalidatePath(`/communities/${guildId}`);
    }

    return {
      success: true,
      data: { postId: post.id },
      message: 'Post published successfully.'
    };
  } catch (error) {
    console.error('[createPostAction] Unexpected error:', error);
    return {
      success: false,
      code: 'INTERNAL_ERROR',
      error: 'An unexpected error occurred while saving your post. Please try again.'
    };
  }
}
```

---

## 3. Optimistic UI Updates & Client Consumption

For high-frequency interactive features (liking posts, toggling bookmarks), waiting for server round-trips creates perceptible UI lag. VibeGrid uses React 19's `useOptimistic` hook paired with Server Actions to deliver instantaneous UI updates:

### Implementation: Optimistic Like Button (`src/components/LikeButton.tsx`)

```tsx
'use client';

import { useOptimistic, useTransition } from 'react';
import { toggleLikeAction } from '@/actions/post.action';
import { Heart } from 'lucide-react';

interface LikeButtonProps {
  postId: string;
  initialLiked: boolean;
  initialLikeCount: number;
}

export function LikeButton({ postId, initialLiked, initialLikeCount }: LikeButtonProps) {
  const [isPending, startTransition] = useTransition();

  // Optimistic state: updates instantly before network resolution
  const [optimisticState, setOptimisticState] = useOptimistic(
    { liked: initialLiked, count: initialLikeCount },
    (current) => ({
      liked: !current.liked,
      count: current.liked ? current.count - 1 : current.count + 1
    })
  );

  const handleToggle = () => {
    startTransition(async () => {
      // 1. Instantly flip UI state
      setOptimisticState(null);

      // 2. Execute Server Action in background
      const result = await toggleLikeAction(postId);
      if (!result.success) {
        // Automatically reverts if the action failed
        console.error('Failed to toggle like:', result.error);
      }
    });
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isPending}
      aria-label={optimisticState.liked ? 'Unlike post' : 'Like post'}
      className={`flex items-center gap-1.5 text-sm transition-colors ${
        optimisticState.liked ? 'text-rose-500 font-semibold' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      <Heart
        className={`w-4 h-4 transition-transform ${
          optimisticState.liked ? 'fill-current scale-110' : ''
        }`}
      />
      <span>{optimisticState.count}</span>
    </button>
  );
}
```

---

## 4. Cache Revalidation Policies

VibeGrid strategically balances server rendering speed with data freshness using Next.js revalidation primitives:

| Route / Layer | Strategy | Revalidation Mechanism | Invalidation Triggers |
| :--- | :--- | :--- | :--- |
| **Home Feed (`/`)** | Dynamic SSR | `revalidatePath('/')` on mutation | New post creation, post deletion |
| **Explore (`/explore`)** | Time-based ISR | `export const revalidate = 60` (1 min) | Background time expiry + high-volume votes |
| **Post Detail (`/posts/[id]`)**| On-Demand Revalidation | `revalidatePath('/posts/[id]')` | New comment added, accepted answer marked |
| **User Profile (`/profile/[u]`)**| Dynamic SSR | `revalidatePath('/profile/[u]')` | Profile bio edit, avatar update, follow/unfollow |
