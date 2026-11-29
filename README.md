# VibeGrid — Developer-Centric Social & Collaboration Platform

> **Modern full-stack distributed social network engineered for developers, featuring interactive code snippets, tech dilemma polls, real-time messaging, and mobile-optimized directional viewport dynamics.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black.svg?logo=next.js)](https://nextjs.org/)
[![Tests](https://img.shields.io/badge/Tests-39%20Suites%20%7C%20169%20Passed-brightgreen.svg)]()
[![Production Status](https://img.shields.io/badge/Production-Live%20VPS-success.svg)](https://www.vibegrid.manakhly.tech)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

---

## ⚡ 10-Second Reviewer & Hiring Manager Scan

- **Live Production URL:** [https://www.vibegrid.manakhly.tech](https://www.vibegrid.manakhly.tech)
- **Pre-Seeded Reviewer Credentials** (Password: `Password#2026!`):
  - **Staff Infrastructure Lead:** `developer_01@vibegrid.manakhly.tech` (`@omar_farooq`)
  - **AI / ML Researcher:** `creator_02@vibegrid.manakhly.tech` (`@sarah_chen`)
  - **Senior Full-Stack Engineer:** `tech_lead_03@vibegrid.manakhly.tech` (`@alex_rivers`)
- **Key Quantifiable Benchmarks:**
  - **327 Automated Unit & Integration Tests** passing at 100% across the monorepo (169 in BFF/Client, 158 in Microservices).
  - **8 Automated HTTP Seeding Flows** populating real developer personas, rich posts with tech dilemma polls, guilds, and threaded discussions.
  - **Sub-50ms Feed & Search Latency** backed by Redis caching and debounced user suggestion lookups.
  - **Radical Server-First (RSC):** Zero `"use client"` on route pages; feeds stream initial 12 posts as direct server HTML children with instant crawlability and hydration.
  - **Mobile Viewport Optimization:** Facebook/Twitter-grade directional scroll collapse restoring 100% reading space on mobile devices.

---

## 🏛️ System Architecture Topology & Clean Architecture Matrix

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                       CLEAN ARCHITECTURE & DDD AUDIT                        │
├──────────────────────────────────────┬──────────────────────────────────────┤
│ 1. VibeGrid (Next.js 14 BFF Monolith)│ 2. VibeGrid_Services (Microservices) │
├──────────────────────────────────────┼──────────────────────────────────────┤
│ • 12 Tactical DDD Domains:           │ • 5 Microservices:                   │
│   - vibe, social, community, qa,     │   - auth, media, onboarding, email,  │
│     engagement, notification, auth,  │     realtime                         │
│     messaging, safety, taxonomy,     │ • Strict 4-Layer Onion in each:      │
│     outbox, github                   │   - Domain (Entities, Value Objects, │
│ • Hexagonal Onion Structure:         │     Ports, Domain Events)            │
│   - Domain (Entities, Value Objects, │   - Application (Use Cases, DTOs)    │
│     Ports, Result<T>)                │   - Infrastructure (Prisma, RabbitMQ,│
│   - Application (Use Cases)          │     MinIO, Redis, Nodemailer)        │
│   - Infrastructure (Prisma Repos,    │   - Interface (Express HTTP, WS,     │
│     Pino Loggers, Redis Caches)      │     RabbitMQ Consumers)              │
│   - Presentation (Server Actions,    │ • Status: **100% Clean Arch**        │
│     API routes, Atomic UI)           │   (Zero DB leaks across layers)      │
│ • Status: **Backend 100% Clean**     │                                      │
│   (Zero direct prisma in actions)    │                                      │
└──────────────────────────────────────┴──────────────────────────────────────┘
```

VibeGrid follows a **Backend-for-Frontend (BFF) + Microservices** decoupled architecture:

```mermaid
flowchart TD
    Client["Next.js 14 Client (Mobile / Desktop)"] -->|HTTPS / WSS| NginxGateway["2-Layer Nginx Edge Gateway (:80 / :443)"]

    subgraph Presentation & BFF Layer
        NginxGateway -->|App Routes & Server Actions| NextBFF["Next.js 14 BFF (:3000)"]
        NextBFF -->|Read Cache / Presence| Redis[("Redis 7 (Cache & PubSub)")]
        NextBFF -->|Relational Entities| Postgres[("PostgreSQL 16 (Prisma ORM)")]
    end

    subgraph Distributed Microservices Cluster
        NginxGateway -->|/api/auth/*| AuthService["Auth Microservice (:8001)"]
        NginxGateway -->|/api/media/*| MediaService["Media Microservice (:8002)"]
        NginxGateway -->|/socket.io/*| RealtimeService["Realtime WebSocket Service (:8005)"]

        AuthService -->|Auth Records| MongoAuth[("MongoDB (Auth Database)")]
        MediaService -->|Object Storage| MinIO[("MinIO S3 Object Store")]
        NextBFF -->|Async Events / Outbox| RabbitMQ["RabbitMQ Message Broker"]
        RabbitMQ -->|q.user.onboarding| OnboardingWorker["Onboarding Worker (:8004)"]
        RabbitMQ -->|q.email.notifications| EmailWorker["Email Notification Worker (:8003)"]
    end
```

---

## ✨ Core Engineering Highlights

### 1. Radical Server-First (RSC) & Clean Architecture
- **Zero-Client Invariant on Routes:** Route pages (`/`, `/explore`, `/bookmarks`, `/profile/[username]`, `/communities`) are pure async Server Components.
- **Children Composition Pattern:** Feed components (`InfiniteScroll`) receive pre-rendered Server Component cards as `{children}`, streaming raw HTML directly to the browser for instant First Contentful Paint (FCP) and optimal SEO indexing.
- **100% Copy Externalization:** User-facing strings are strictly decoupled into 7 per-domain JSON dictionaries under `src/data/` (Millensys pattern with `"en"` language nesting), preventing hardcoded UI strings in controllers or JSX.

### 2. Mobile-First Directional Viewport Dynamics
- **Single-Layer Consolidated Header:** Replaced permanent 3-layer sticky headers with a consolidated 64px header and an expanding on-demand search input.
- **Directional Scroll Animation:** Automatically hides top header (`-translate-y-full`) and bottom navigation bar (`translate-y-full`) on scroll down, expanding content viewing area to 100%. Glides smoothly back (`translate-y-0`) on scroll up.
- **Hysteresis & Overscroll Shielding:** Built with a custom React hook (`useScrollDirection`) featuring 12px deadzone threshold and iOS Safari elastic bounce rejection.

### 3. Rich Social Developer Interactions
- **Tech Dilemma Polls:** Live interactive voting widgets displaying calculated real-time vote distribution and percentages.
- **Markdown & Syntax Highlighted Snippets:** Clean code block rendering with language detection and copy-to-clipboard actions.
- **Threaded Discussions & Social Graph:** Contextual `@mentions`, in-text `#hashtags` routing to `/explore?tag=...`, quote-vibes, re-grids, and bookmarks.
- **Real-Time Direct Messaging & Badges:** Socket.IO multi-client broadcasting, live typing indicators, and instant unread notification badge counters.

### 4. Enterprise Security & Resilience
- **RS256 Asymmetric Authentication:** Access tokens signed via private keys and verified statelessly across services via public RSA keys.
- **MinIO Object Isolation:** Zero direct file uploads to API servers; presigned upload and view URLs with short TTL expiry.
- **Transactional Outbox Pattern:** Guarantees at-least-once message delivery from PostgreSQL to RabbitMQ with retry backoff and claim leases.
- **Structured JSON Logging:** Pino logging with correlation ID tracing and automated PII redaction.

---

## 🧪 Automated Test Suite Scorecard

```text
Test Suites: 39 passed, 39 total
Tests:       169 passed, 169 total
Snapshots:   0 total
Time:        4.515 s
Status:      100% PASS (Zero Regressions, Zero Skipped)
```

Targeted suites cover:
- **Taxonomy & Feeds:** Category & vibe creation, Redis cache fallback, invalidation.
- **Notification Subsystem:** Pagination, unread counter calculation, read state persistence.
- **Auth & Session Management:** User sync, credential rotation, token verification.
- **SEO & Social Graph:** Dynamic metadata, OpenGraph cards, JSON-LD structured data generators.
- **Real-Time & Workers:** Outbox relay, search indexer worker, notification pruner, fan-out worker.

---

## 🚀 Local Development Setup

### Prerequisites
- Node.js 20+
- PostgreSQL 16
- Redis 7
- Docker & Docker Compose (for microservices)

### 1. Installation
```bash
git clone https://github.com/Ahmed-Manakhly/VibeGrid.git
cd VibeGrid
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` and configure your database credentials:
```bash
cp .env.example .env
```

### 3. Database Migration
```bash
npx prisma generate
npx prisma db push
```

### 4. Run Development Server
```bash
npm run dev
# Open http://localhost:3000
```

### 5. Run Verification & Test Suite
```bash
# Typecheck
npx tsc --noEmit

# Run all 39 Jest test suites
npm test -- --runInBand
```

---

## 🤖 Automated HTTP Seeding Engine

The platform includes an automated HTTP seeding suite in `seeding_scripts/` capable of populating realistic developer environments:

```bash
# Execute full sequential seeding (Flows 00 through 07)
cd seeding_scripts
node run_all.js

# Targeted bot-only reset (preserves real user accounts)
node reset_all.js
```

---

## 📄 License
This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
