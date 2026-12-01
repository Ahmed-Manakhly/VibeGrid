# 🎯 VibeGrid Frontend — Project Overview, Product Vision & SRS Translation

> **Standards:** Business Requirements Translation (P.E. Idea $\rightarrow$ PRD $\rightarrow$ SRS $\rightarrow$ HLD $\rightarrow$ Clean Code), Modular Monolith BFF, Bounded Context Mapping  
> **Source Documents:** `.ai/00_inception/01-IDEA_IN_P.E.md`, `02-PRD.md`, `03-SRS.md`

---

## 📖 Table of Contents
1. [From Business Problem to Engineering Reality](#1-from-business-problem-to-engineering-reality)
2. [The 4-Stage Architectural Translation Pipeline](#2-the-4-stage-architectural-translation-pipeline)
3. [Core Product Modules & User Journeys](#3-core-product-modules--user-journeys)
4. [Master Feature Implementation & Roadmap Index](#4-master-feature-implementation--roadmap-index)
5. [Frontend Clean Architecture & Directory Organization](#5-frontend-clean-architecture--directory-organization)

---

## 1. From Business Problem to Engineering Reality

### The Core Problem Statement:
Mainstream social networks (X/Twitter, LinkedIn, Reddit) suffer from systemic flaws when used by software engineers:
- **Noise & Low Signal:** Technical discussions are diluted by algorithmic rage-bait, generic memes, and consumer marketing.
- **Broken Developer Context:** Code snippets are fundamentally second-class citizens—posted as raw unindented text, low-res screenshots, or lacking syntax highlighting.
- **Disconnected Identity:** Developer profiles on mainstream platforms sever personal identity from actual engineering work, tech stacks, and verified domain skills.

### The VibeGrid Solution:
VibeGrid is a **high-signal developer ecosystem** designed from the ground up for technical collaboration:
1. **First-Class Code Primitives:** Native multi-language syntax highlighting, copyable code blocks, and language tags.
2. **Tech Dilemma Polls:** Structured technical decision voting (e.g. *PostgreSQL vs MongoDB for Auth?*, *GraphQL vs REST in 2026?*).
3. **Q&A with Accepted Solutions:** Technical problem solving with verifiable resolution badges and author attribution.
4. **Developer Communities (Guilds):** Domain-specific technical hubs (Next.js, Kubernetes, AI/ML, Security, Mobile).

---

## 2. The 4-Stage Architectural Translation Pipeline

Every line of production code in VibeGrid is strictly derived from verified requirement specifications:

```mermaid
flowchart TD
    Idea["1. Idea in Plain English (01-IDEA_IN_P.E.md)\n(Target Personas, Core Value Proposition, Non-Goals)"]
    PRD["2. Product Requirements Document (02-PRD.md)\n(User Journeys, Functional Modules, Feature Epics)"]
    SRS["3. Software Requirements Specification (03-SRS.md)\n(FRs, NFRs, Security Specs, Cookie Paths, Ingress Rules)"]
    HLD["4. High-Level Design & Clean Architecture\n(DDD Bounded Contexts, Repositories, Use Cases, Ports/Adapters)"]
    Code["5. Production Codebase (VibeGrid & VibeGrid_Services)\n(327 Tests, Zero-Client SSR, Semantic Tokens, Centralized Copy)"]

    Idea --> PRD
    PRD --> SRS
    SRS --> HLD
    HLD --> Code
```

---

## 3. Core Product Modules & User Journeys

The platform guides developers through an integrated lifecycle journey:

```text
Registration ──► Verification/Login ──► Profile Completion ──► Feed Preferences (Interests)
                                                                       │
                                                                       ▼
Direct Messaging ◄── Developer Discovery ◄── Personalized Feed (Vibes, Media, Code)
      │                                                                │
      ▼                                                                ▼
Realtime Chat ──► Notifications & Bookmarks ◄── Post Creation (Polls, Q&A, Showcases)
```

### Module Breakdown:
1. **Authentication & Identity Hub:** Email registration, OTP email verification, Google/GitHub OAuth, and automatic profile generation.
2. **Dynamic Personalized Feed:** Multi-tab home feed filtering by Topics (`Frontend`, `DevOps`, `AI/ML`), Vibes (`Clean Code`, `Architecture`), and Communities.
3. **Rich Post Creation Suite:** Multi-modal post composer supporting formatted text, S3 image attachments, dilemma polls, and code snippets.
4. **Community Guilds:** Joinable technical spaces with dedicated member rosters, guild-specific discussions, and activity counters.
5. **Private Direct Messaging:** Real-time 1-on-1 chat threads powered by Socket.io and Redis with live typing indicators and unread count badges.

---

## 4. Master Feature Implementation & Roadmap Index

VibeGrid's release roadmap encompasses 48 vertical feature releases tracked in `.ai/phases/ROADMAP_AUDIT_INDEX.md`:

| Release Milestone | Key Capabilities | Status | Verification Evidence |
|---|---|:---:|---|
| **Phase 01: MVP Foundation** | Dual-Ingress BFF, Monorepo, PostgreSQL Core Schema | 🟢 **LIVE** | Automated CI/CD + 39 Test Suites |
| **Phase 02: Dev Content Primitives** | Code blocks, syntax highlighting, 4 post types | 🟢 **LIVE** | Flow 02 Seeding Bot |
| **Phase 03: Topic Routing** | Tag filtering, hashtag click navigation, likers popover | 🟢 **LIVE** | Flow 03 Seeding Bot |
| **Phase 04: Technical Q&A** | Q&A posts, accepted answer mark (`isSolution`) | 🟢 **LIVE** | Unit Tests + Seeding |
| **Phase 05: Show & Ship Mode** | Project showcases, live demo/repo links | 🟢 **LIVE** | Flow 02 Seeding Bot |
| **Phase 07: Dev Profile Showcase** | Multi-tab profile hub, MinIO avatars, tech stacks | 🟢 **LIVE** | Flow 01 Seeding Bot |
| **Phase 08: Tech Dilemma Polls** | Dilemma voting, expiration tracking, live results | 🟢 **LIVE** | Flow 02 & 04 Seeding Bots |
| **Phase 10: Private Messaging** | 1-on-1 chat threads, read receipts, Socket.io | 🟢 **LIVE** | Flow 07 Seeding Bot |
| **Phase 39: Enterprise SEO Engine** | 5 Pillars of SEO, JSON-LD, GSC (93 pages) & Bing | 🟢 **LIVE** | GSC & Bing Live Verification |
| **Phase 40: Seeding & Multi-DB Wipe** | 8 autonomous bots, consumable 2-file queue, multi-DB wipers | 🟢 **LIVE** | `node run_all.js` verified |
| **Phases 41–48: Planned Evolution** | Audio spaces, AI code reviews, bounty escrow, webhooks | ⏳ **ROADMAP** | Formal architecture specs drafted |

---

## 5. Frontend Clean Architecture & Directory Organization

VibeGrid adheres to **Strict Clean Architecture & Domain-Driven Design (DDD)**:

```
src/
├── actions/                          # Next.js Server Actions (Primary Web Ingress)
│   ├── auth.action.ts                # Session mutations & cookie handling
│   ├── post.action.ts                # Post creation, editing, deletion, voting
│   └── safety.action.ts              # Trust & safety reporting
├── app/                              # Next.js App Router (Pure RSC Pages & Layouts)
│   ├── api/                          # Public REST Endpoints (External Ingress)
│   ├── explore/                      # Discovery & trending feeds
│   ├── communities/                  # Guild space routes
│   └── profile/                      # Developer showcase routes
├── components/                       # Atomic Micro-Leaf Interactive Components
├── content/                          # Centralized Copy Dictionaries (copy.json)
├── lib/                              # Shared Utilities (SEO, Prisma, Bootstrap)
└── modules/                          # Bounded Context Domain Cores (Clean Arch)
    ├── auth/                         # Domain Use Cases, Entities, Repositories
    ├── user/                         # User profile use cases & Prisma adapters
    └── vibe/                         # Post, poll, and feed domain logic
```
