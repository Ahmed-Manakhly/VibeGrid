# VibeGrid Frontend — System Architecture & Engineering Guide

Welcome to the frontend and BFF architecture guide for **VibeGrid**—the developer collaboration platform built with Next.js 14 App Router, React Server Components (RSC), and Tailwind CSS.

---

## 1. Architectural Philosophy

The frontend architecture prioritizes performance, discoverability, and clean boundaries:

1. **Radical Server-First Rendering**: The web is built on HTML. Feeds, public user profiles, and guild pages render on the server as static HTML streams, eliminating client-side layout shifts (CLS) and optimizing page load speeds for search crawlers.
2. **Micro-Leaf Client Confinement**: The `"use client"` directive is restricted to atomic, interactive leaves (such as `<LikeButton />`, `<FollowButton />`, and `<CommentInput />`). Cards, lists, and layout shells remain pure server components.
3. **Dual-Ingress BFF Architecture**:
   - **Internal Gate (Server Actions):** React Server Components and UI client leaves execute mutations directly via `src/actions/*` for zero-overhead, typed, optimistic interactions.
   - **External Gate (Public REST API):** HTTP endpoints in `src/app/api/*` expose pure REST routes for external tooling, Postman Desktop evaluation (v2.1.0), Millensys HTTP seeding bots (`run_all.js`), and automated post-deployment cache warming (`warm-cache.sh`). Both gates consume the unified Clean Architecture domain core (`src/modules/*`).

---

## 2. Component Rendering Pipeline

```mermaid
flowchart TD
    Browser["Client Browser / Web Crawler"] -->|GET /| Page["src/app/page.tsx (Async Server Component)"]
    Page -->|Prisma Query| DB[("PostgreSQL 16")]

    subgraph Server Streaming Pipeline
        Page -->|12 Posts Streamed as Pure HTML| HTML["Raw Server HTML (FCP <800ms)"]
        Page -->|Pass initialPosts as children| Scroller["InfiniteScroll.tsx (Client Shell)"]
    end

    HTML --> Browser
    
    subgraph Client Hydration Boundary
        Scroller -.->|Hydrate on scroll| LeafButton["Micro-Leaf: LikeButton ('use client')"]
        Scroller -.->|Hydrate on scroll| LeafMenu["Micro-Leaf: PostActionsMenu ('use client')"]
    end
```

---

## 3. Technical Debt Ledger & Refactoring Roadmap

To maintain engineering transparency, all known frontend debt items are tracked with actionable remediation targets:

| Identifier | Component | Line Count | Current State | Target Solution | Timeline |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TD-FE-01** | `src/app/messages/MessagesPageClient.tsx` | 1,649L | Monolithic client component managing chat rooms, message lists, and inputs | Split into `ChatSidebar`, `MessageViewport`, `MessageComposer`, and custom hook `useChatSession` (<200L each) | Q1 2027 |
| **TD-FE-02** | `src/actions/post.action.ts` | 1,106L | Monolithic server action mixing post creation, media validation, and notifications | Implement Command Pattern: `CreatePostCommand`, `AddCommentCommand`, `LikePostCommand` | Q1 2027 |
| **TD-FE-03** | `src/components/CommentCard.tsx` | 590L | Handles nested replies, edit forms, deletion modals, and markdown rendering | Atomic decomposition into `CommentHeader`, `CommentBody`, `CommentActions`, and `ReplyForm` | Q2 2027 |
| **TD-FE-04** | `src/components/CreatePostForm.tsx` | 505L | Combines image uploads, poll creator, code snippet input, and post submission | Extract `MediaAttachmentPicker`, `PollBuilderModal`, and `CodeSnippetEditor` subcomponents | Q2 2027 |
