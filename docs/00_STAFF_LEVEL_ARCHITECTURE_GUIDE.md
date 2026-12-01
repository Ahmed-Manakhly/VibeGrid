# 🏛️ VibeGrid Frontend & BFF — Staff-Level Architecture Guide

Welcome to the frontend and Backend-for-Frontend (BFF) architecture guide for **VibeGrid**—the developer collaboration platform built with Next.js 14 App Router, React Server Components (RSC), Clean Architecture, Tactical DDD, and Tailwind CSS.

---

## 1. Architectural Philosophy

The frontend and BFF layer follow four strict engineering pillars:

1. **Radical Server-First Rendering**: Feeds, public developer profiles, post details, and community guild pages render on the server as streamed HTML via async React Server Components, eliminating client-side layout shifts (CLS) and ensuring instant crawler indexability.
2. **Micro-Leaf Client Confinement**: The `"use client"` directive is restricted to isolated interactive leaves (`LikeButton`, `BookmarkButton`, `PollOptionButton`, `FollowButton`). Cards, list containers, and route pages remain pure Server Components composed via `{children}` slots.
3. **Dual-Ingress BFF Architecture**:
   - **Gate 1 — Internal Server Actions (`src/actions/*`):** First-party React UI leaves invoke Server Actions directly for zero-HTTP-overhead, typed `ActionResult<T>` responses and optimistic UI updates (`useOptimistic`).
   - **Gate 2 — Public HTTP REST API (`src/app/api/*`):** Clean REST handlers serve Postman QA suites, automated cache warming (`warm-cache.sh`), and the 8-flow HTTP seeding engine (`seeding_scripts/`). Both gates execute the exact same Clean Architecture Use Cases.
4. **Dependency Inversion & Clean Boundaries**: Domain Use Cases depend strictly on TypeScript repository ports (`domain/`), never directly on Prisma, Redis, or external HTTP clients (`infrastructure/`).

---

## 2. Clean Architecture Bounded Contexts (`src/modules/`)

The BFF domain core is partitioned into 12 cohesive bounded context modules following `domain/` $\rightarrow$ `application/` $\rightarrow$ `infrastructure/` onion layering:

| Module (`src/modules/*`) | Key Domain & Application Building Blocks | Infrastructure Adapters |
|---|---|---|
| **`vibe`** | `CreateVibe`, `DeleteVibe`, `GenerateFeed`, `GetPostById`, `PostContentValueObject`, `FeedRecommendationScorer`, `TrendingShipsScorer`, `ExplorePostsCriteria` | `PrismaVibeRepository`, `PrismaPollRepository`, `VibeFeedQueryConfig` |
| **`auth`** | `ChangePassword`, `GetUser`, `SyncUser`, `RefreshSessionCoordinator`, `IAuthGateway`, `IAuthRepository` | `BffAuthGateway`, `PrismaAuthRepository`, `refreshCoordinator` |
| **`social`** | `ExportUserData` (GDPR export), `GetProfile`, `GetSuggestedUsers`, `GetUserInterests`, `IsFollowing` | `PrismaSocialRepository` |
| **`engagement`** | `AddComment`, `DeleteComment`, `ToggleBookmark`, `ToggleLike`, `ToggleReGrid` | `PrismaEngagementRepository` |
| **`community`** | `CommunityUseCases`, `ICommunityRepository` | `PrismaCommunityRepository` |
| **`messaging`** | `StartConversation`, `SendMessage`, `GetMessages`, `DeleteMessage`, `ChatMessageParser` | `PrismaMessagingRepository` |
| **`notification`** | `GetNotifications`, `MarkAsRead`, `NotificationEventHandler`, `notifyMentionedUsers` | `PrismaNotificationRepository` |
| **`qa`** | `AcceptSolution`, `IQARepository` | `PrismaQARepository` |
| **`safety`** | `TrustSafetyUseCases`, `ITrustSafetyRepository` | `PrismaTrustSafetyRepository` |
| **`outbox`** | `OutboxEvent`, `IOutboxRepository` | `PrismaOutboxRepository`, `TransactionalOutboxEventBus` |
| **`github`** | `GitHubRepoMetadata`, `IGitHubRepoRepository` | `CachedGitHubRepoRepository` |
| **`config`** | Fail-fast environment resolution & dual-mode URL selection | `EnvConfigRepository` |

---

## 3. Component Rendering Pipeline (Canonical `{children}` RSC Pattern)

```mermaid
flowchart TD
    Browser["Client Browser / Search Crawler"] -->|GET /| Page["src/app/page.tsx (Async Server Component)"]
    Page -->|GenerateFeed Use Case| Prisma[("PostgreSQL 16")]

    subgraph ServerStreaming["Server Streaming Pipeline"]
        Page -->|Initial 12 Posts as Server HTML| HTML["Pre-Rendered HTML Stream"]
        Page -->|Pass server-rendered cards as children| Scroller["InfiniteScroll.tsx (Client Logic Wrapper)"]
    end

    HTML --> Browser

    subgraph MicroLeafHydration["Micro-Leaf Client Hydration"]
        Scroller -.->|Hydrate only interactive buttons| Like["LikeButton ('use client')"]
        Scroller -.->|Hydrate only interactive buttons| Poll["PollVoteButton ('use client')"]
    end
```

---

## 4. Transactional Outbox & Feed Recommendation Scoring

### 4.1 Transactional Outbox Event Bus (`src/modules/outbox/`)
To guarantee at-least-once domain event durability without distributed two-phase commit hazards, `TransactionalOutboxEventBus` appends domain events (`VibeCreatedEvent`, `UserFollowedEvent`, `LikeToggledEvent`, etc.) to PostgreSQL inside the **same Prisma transaction** (`tx`) as the business mutation before dispatching asynchronous in-memory subscribers.

### 4.2 Deterministic Feed Scoring (`FeedRecommendationScorer`)
Posts are ranked deterministically using multi-signal weighted scoring bounded against spam:
- **Relationship Signal:** `+35` points if the author (or a reposter who re-gridded the post) is followed by the viewer.
- **Interest & Tech Tag Relevance:** `+25` points for matching a user's preferred category and `+25` points for followed `#tags`.
- **Gravity-Decayed Engagement (capped at 30 pts):** `(likes * 1 + comments * 2 + bookmarks * 3 + regrids * 2.5) * 20 / (ageHours + 2)^1.5`.
- **Bounded Freshness (max 20 pts):** Linear decay over a 48-hour window.
- **Technical Content Boost:** `+15` points for interactive `DILEMMA_POLL` posts and `+15` points for `PROJECT_SHIP` launches.

---

## 5. Brownfield Refactoring Roadmap

Known legacy files exceeding the 300-line single-responsibility target are tracked transparently for post-v1.0.0 modularization:

| Identifier | Component | Line Count | Current State | Target Decomposition |
| :--- | :--- | :---: | :--- | :--- |
| **TD-FE-01** | `src/app/messages/MessagesPageClient.tsx` | 1,649L | Monolithic client shell managing rooms, messages, and composer | Split into RSC layout + `ChatSidebar`, `MessageViewport`, `MessageComposer`, and `useChatSession` (<200L each) |
| **TD-FE-02** | `src/actions/post.action.ts` | 1,106L | Aggregated Server Action file covering post, poll, and comment mutations | Decompose by aggregate into `post.action.ts`, `poll.action.ts`, `comment.action.ts` |
| **TD-FE-03** | `src/components/CommentCard.tsx` | 590L | Handles nested replies, inline editing, deletion dialogs, and markdown | Split into `CommentHeader`, `CommentBody`, `CommentActions`, and `ReplyForm` |
| **TD-FE-04** | `src/components/CreatePostForm.tsx` | 505L | Combines image attachments, dilemma poll builder, and code editor | Extract `MediaAttachmentPicker`, `PollBuilderModal`, and `CodeSnippetEditor` |
