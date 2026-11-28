# VibeGrid Frontend — Project Overview & Product Experience

An overview of the VibeGrid client architecture, product vision, and core user workflows.

---

## 1. Product Vision & Market Fit

VibeGrid is a collaborative developer platform that bridges developer social networking, specialized guilds (communities), and real-time collaboration.

### 1.1 Core Feature Breakdown
1. **Interactive Global & Explore Feeds**:
   - Rich markdown formatting with syntax-highlighted code snippets.
   - Media attachments (images, video demos) and interactive polls.
   - Tag-based taxonomy filtering (`#typescript`, `#architecture`, `#devops`).
2. **Developer Guilds (Communities)**:
   - Topic-based community spaces with public or invite-only access.
   - Member roles (Owner, Moderator, Member) and custom community discussion tabs.
3. **Real-Time Direct Messaging**:
   - Ephemeral WebSocket channels powered by Socket.io and Redis.
   - Typing indicators, online status dots, and instant unread count badges.
4. **Rich Social Graph**:
   - Bi-directional follow graphs, bookmarks, and aggregated activity feeds.

---

## 2. Directory Structure & Organization

```text
VibeGrid/
├── prisma/                         # PostgreSQL relational schema & migrations
│   ├── schema.prisma               # 18 relational models with foreign keys
│   └── migrations/                 # Historical SQL migration trail
├── public/                         # Static icons, OG templates, brand assets
├── src/
│   ├── actions/                    # Next.js Server Actions (BFF mutation layer)
│   │   ├── auth.action.ts          # Session cookies & login dispatch
│   │   ├── post.action.ts          # Post creation, liking, and bookmarking
│   │   ├── comment.action.ts       # Threaded discussion comments
│   │   └── guild.action.ts         # Community membership and moderation
│   ├── app/                        # Next.js 14 App Router routes & layouts
│   │   ├── (auth)/                 # Login, register, forgot-password route groups
│   │   ├── explore/                # Public trending feeds (Server Component)
│   │   ├── bookmarks/              # Authenticated user saved posts (Server Component)
│   │   ├── communities/            # Guilds directory and community hub
│   │   ├── messages/               # Direct messaging client interface
│   │   ├── layout.tsx              # Root HTML layout with theme & auth providers
│   │   ├── page.tsx                # Primary home feed (Server Component)
│   │   ├── robots.ts               # Programmatic search engine crawler rules
│   │   └── sitemap.ts              # Dynamic XML sitemap generator
│   ├── components/                 # Atomic UI components and micro-leaves
│   │   ├── ui/                     # Shadcn UI primitives (button, dialog, input)
│   │   ├── InfiniteScroll.tsx      # Canonical RSC composition feed wrapper
│   │   ├── PostCard.tsx            # Feed post presentation card
│   │   └── NotificationsList.tsx   # Decomposed notification items
│   ├── content/                    # SEO keywords and metadata configurations
│   ├── data/                       # 100% Externalized multilingual copy dictionaries
│   │   ├── auth.json
│   │   ├── common.json
│   │   ├── feed.json
│   │   └── profile.json
│   ├── hooks/                      # Custom React hooks (useRealtime, useDebounce)
│   └── lib/                        # Prisma singleton, auth tokens, error handlers
└── docs/                           # Staff-Level Architecture Suite (00-06)
```
