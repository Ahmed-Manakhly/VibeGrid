# VibeGrid Frontend — BFF Architecture & Server Actions Integration

A technical analysis of the Backend-for-Frontend (BFF) layer in VibeGrid, covering Server Actions, error handling standards, revalidation policies, and optimistic UI updates.

---

## 1. Architectural Role of the Next.js BFF: The Dual-Ingress Gateway Pattern

In VibeGrid, the Next.js server runtime acts as an integrated **Backend-for-Frontend (BFF)** that operates a **Dual-Ingress Architecture** for all application capabilities:

```mermaid
flowchart TD
    subgraph Ingress Gateways
        UI["Web App Components & Interactive Leaves"] -->|Gate 1: Internal React Server Actions| SA["src/actions/*\n(Direct BFF Internal Ingress)"]
        External["External Tools: Postman, Seed Bots, Cache Warmer"] -->|Gate 2: Public REST Endpoints| REST["src/app/api/*\n(Public HTTP REST Ingress)"]
    end

    subgraph BFF Application & Domain Core
        SA --> CleanCore["Domain Use Cases & Repositories\n(src/modules/* & DI Container)"]
        REST --> CleanCore
    end

    subgraph Storage & Microservices
        CleanCore --> Postgres[("PostgreSQL 16\n(Prisma ORM)")]
        CleanCore --> Redis[("Redis 7 Cache\n(Timelines & Sessions)")]
        CleanCore --> Services["VibeGrid_Services Cluster\n(:8001 Auth, :8002 Media, :8005 Realtime)"]
    end
```

### The Two Ingress Gates:
1. **Gate 1: Internal Server Actions (`src/actions/*`) &mdash; Primary Frontend App Ingress:**
   - **Audience:** First-party React Server Components, client hooks, forms, and optimistic leaves inside the Next.js web application.
   - **Execution Model:** Direct server-side function execution within the Next.js BFF process.
   - **Key Benefits:** Zero HTTP fetch serialization overhead, automatic request context and cookie propagation (`getCurrentSession()`), native integration with React 19's `useOptimistic` and `useTransition`, typed return envelopes (`ActionResult<T>`), and zero public CORS surface.

2. **Gate 2: Public HTTP REST API (`src/app/api/*`) &mdash; External Ingress:**
   - **Audience:** External evaluation tools, Postman Collection (v2.1.0), automated post-deploy cache warming (`warm-cache.sh`), autonomous HTTP seeding bots (`run_all.js`), and health check probes.
   - **Execution Model:** Standard HTTP/JSON request handlers (`NextResponse.json(...)`).
   - **Key Benefits:** Allows complete automated platform seeding, synthetic test runs, post-deployment cache hydration, and third-party API exploration without requiring headless browser execution.

Both gates share the exact same underlying Clean Architecture Domain Use Cases and Repositories (`src/modules/*`), guaranteeing 100% business logic parity across web UI and external REST callers.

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
