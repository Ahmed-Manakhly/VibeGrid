# 💻 VibeGrid Frontend — Features, Modules & User Journeys

An end-to-end engineering walkthrough of the user-facing features implemented across VibeGrid's 40 completed product phases (`https://www.vibegrid.manakhly.tech`).

---

## 📖 Table of Contents
1. [Core User Lifecycle Journey](#1-core-user-lifecycle-journey)
2. [Developer Content Primitives & Rich Posts](#2-developer-content-primitives--rich-posts)
3. [Technical Q&A & Accepted Solutions](#3-technical-qa--accepted-solutions)
4. [Tech Dilemma Polls](#4-tech-dilemma-polls)
5. [ReGrid Quotes, GitHub Repo Cards & Hashtag Routing](#5-regrid-quotes-github-repo-cards--hashtag-routing)
6. [Developer Communities (Guilds)](#6-developer-communities-guilds)
7. [Real-Time Direct Messaging & Presence](#7-real-time-direct-messaging--presence)
8. [Trust & Safety, Policy Center & GDPR Export](#8-trust--safety-policy-center--gdpr-export)

---

## 1. Core User Lifecycle Journey

```text
Registration / OAuth ──► Email OTP Verification ──► Topic Onboarding (Interests)
                                                               │
                                                               ▼
Direct Messaging ◄── Developer Discovery & Follow ◄── Personalized RSC Feed
      │                                                        │
      ▼                                                        ▼
Live WebSocket Alerts ◄── Bookmarks & Notifications ◄── Publish (Code / Poll / Q&A / Ship)
```

---

## 2. Developer Content Primitives & Rich Posts

Developers publish four purpose-built content types (`VIBE`, `QUESTION`, `SHOWCASE`, `ARTICLE`) with full syntax highlighting and direct-to-S3 image attachments:
- **Code Blocks (`CodeBlockViewer.tsx`):** Syntax-highlighted code snippets with language tagging and one-click copy.
- **Project Ship / Launch Mode (`PROJECT_SHIP`):** Dedicated showcase cards linking live demos, GitHub repositories, and tech stack context (`ShipTechContext`).
- **Multi-Image Attachments:** Uploaded directly via MinIO presigned PUT URLs (both in top-level posts and in comments/replies).

---

## 3. Technical Q&A & Accepted Solutions

Questions (`QUESTION`) integrate first-class resolution workflows (`src/modules/qa/application/AcceptSolution.usecase.ts`):
- Any threaded comment reply (`parentId` recursive tree) can be marked as the **Accepted Solution** (`isSolution: true`) by the question author.
- Posts with accepted answers display verified resolution badges and surface the solution directly beneath the question.

---

## 4. Tech Dilemma Polls

Structured technical decision polls (`src/modules/vibe/domain/Poll.ts`) allow developers to crowdsource architecture opinions (e.g., *PostgreSQL vs MongoDB for Auth?*):
- Enforces unique single-vote database constraints (`@@unique([pollId, userId])`) and expiration timestamps.
- Supports real-time vote percentage bars, notification dispatch to poll creators, and feed ranking boosts (`+15` points in `FeedRecommendationScorer`).

---

## 5. ReGrid Quotes, GitHub Repo Cards & Hashtag Routing

- **ReGrid & Quote Vibes (`ToggleReGrid.usecase.ts`):** Developers can repost or quote-comment (`quotedPostId`) existing posts. ReGrids refresh the post's effective timestamp in `FeedRecommendationScorer` for followers.
- **GitHub Repository Unfurling (`CachedGitHubRepoRepository.ts`):** Sharing a GitHub repository URL renders an interactive repo card with cached stars, language, and description metadata.
- **Unified Hashtag & Mention Linking (`TruncatedLinkifiedText.tsx` & `MentionTextarea.tsx`):**
  - Context-aware `@mention` autocomplete popover while composing posts or comments.
  - Inline `#hashtags` route consistently to `/explore?tag=<slug>` (matching tag pills in `PostCard` and `TrendingSidebar`).

---

## 6. Developer Communities (Guilds)

Topic-scoped engineering circles (`/communities` and `/communities/[slug]`):
- **Guild Discovery & Membership (`src/modules/community/`):** Users browse guilds, join/leave with one click, and filter feeds strictly within a community context.
- **Trending Guild Suggestions:** Right sidebar dynamically recommends guilds aligned with the user's selected tech interests.

---

## 7. Real-Time Direct Messaging & Presence

Private 1-on-1 developer conversations (`/messages`):
- **WebSocket Mesh (`Socket.io` + Redis Pub/Sub):** Real-time message delivery, live `chat:typing` indicators (guarded by membership and block checks), and online presence badges.
- **URL-Synchronized Conversations:** Deep-linking via `?conversationId=...` preserves active thread state cleanly without race conditions on unread badges.
- **Dual-Copy Message Clearing:** Users can clear conversation history on their own side without deleting the peer's history (`clearedAt`).

---

## 8. Trust & Safety, Policy Center & GDPR Export

- **Platform Policy Center (`PlatformPolicyCenter.tsx`):** Centralized interactive rules gate covering community conduct, commenting, messaging, and route security.
- **Blocking & Moderation Reporting (`src/modules/safety/`):** Users can block accounts (cascade-shielding feeds, comments, DMs, and typing indicators) and submit content violation reports.
- **GDPR Personal Data Export (`ExportUserData.usecase.ts`):** Available in `/settings`—exports complete user profile, posts, comments, likes, bookmarks, and workstation session metadata in downloadable JSON.
