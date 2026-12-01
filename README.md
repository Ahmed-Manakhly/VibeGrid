# 🎨 VibeGrid Frontend & Backend-For-Frontend (BFF)

> **Enterprise Senior / Staff Software Engineering Portfolio Project**  
> Architected, engineered, and maintained by **Ahmed Manakhly** ([manakhly.tech](https://manakhly.tech) | [GitHub Profile](https://github.com/Ahmed-Manakhly))  
>  
> 🌐 **Live Production Application:** [https://www.vibegrid.manakhly.tech](https://www.vibegrid.manakhly.tech)  
> 📖 **Companion Backend Repository:** [`VibeGrid_Services`](https://github.com/Ahmed-Manakhly/VibeGrid_Services) (Distributed Microservices Cluster)

---

## ⚡ 10-Second Architectural Overview
- **Product Domain:** Technical social community & discussion platform with rich posts, dilemma polls, code snippets, interactive developer communities, bidirectional following, threaded discussions, and real-time private messaging.
- **Frontend Core:** Next.js 14 App Router, React 19, Server Actions, TypeScript, Tailwind CSS, Shadcn UI.
- **Radical Server-First Architecture:** Pure React Server Component (RSC) feeds with canonical micro-leaf client boundary isolation.
- **Strict Quality Invariants:** Zero raw text in JSX (100% externalized to `content/copy.json`), zero raw hex/rgb colors (100% semantic dual-mode tokens), and strict `<300 LOC` single-responsibility components.
- **Enterprise Caching & Performance:** Custom `RedisCacheService` with single-flight stampede defense, randomized TTL jitter, distributed Lua locks, and Lua sliding window rate limiters.
- **5 Pillars of Enterprise SEO:** 100% SSR metadata purity, JSON-LD structured data schemas, dynamic XML sitemaps (93 pages verified in Google Search Console & Bing Webmaster Tools).
- **Test Baseline:** 39 test suites, 169 automated unit & integration tests (100% PASS, 0 failures), strict `tsc --noEmit` typecheck clean.

---

## 🚀 Quick Start & Multi-Repo Integration

> ⚠️ **Important Architecture Prerequisite (`VibeGrid_Services` Required):**
> `VibeGrid` is the **Frontend & Next.js BFF** layer of a two-repository distributed platform. To authenticate users, upload media to MinIO, receive real-time WebSocket updates, or connect to PostgreSQL/Redis, **you MUST also clone and run the companion backend repository: [`VibeGrid_Services`](https://github.com/Ahmed-Manakhly/VibeGrid_Services)**.

### Side-by-Side Repository Setup:
```bash
# 1. Clone both repositories into the same parent directory
git clone https://github.com/Ahmed-Manakhly/VibeGrid_Services.git
git clone https://github.com/Ahmed-Manakhly/VibeGrid.git

# 2. Create the shared Docker network used by both repos
docker network create vibegrid_net

# 3. Start VibeGrid_Services first (DBs, API Gateway :8000, Auth, Media, Email, Onboarding, Realtime)
# 4. Then start VibeGrid BFF (:3000), wired via BASE_API_URL_* and JWT_PUBLIC_KEY
```

Looking to run the web application locally, launch the full Docker cluster, execute the 8-flow seeding engine, or run Postman API tests?  
👉 **[Read the Full QUICKSTART Guide (Shared Two-Repo Runbook)](./QUICKSTART.md)**

### Test Credentials (Live on Production & Local Dev):
- **Pre-Verified Admin:** `admin@vibegrid.manakhly.tech` | `V1b3Gr1d_Adm!n2026`
- **Pre-Verified Super Admin:** `dev@vibegrid.manakhly.tech` | `V1b3Gr1d_D3v!2026`
- **Seed Personas (8 Devs):** `developer_01@vibegrid.manakhly.tech` (`@omar_farooq`, password: `Password#2026!`)

---

## 📖 Complete Documentation Book Framework

The `VibeGrid` web application contains comprehensive, publication-grade engineering documentation organized as a unified chapter book inside the [`docs/`](./docs) directory:

| Chapter | Document Title | Technical Architecture Scope |
|:---:|:---|:---|
| 📘 **00** | **[Staff-Level Architecture Guide](./docs/00_STAFF_LEVEL_ARCHITECTURE_GUIDE.md)** | BFF Dual-Ingress Gateway pattern (Server Actions vs REST), Clean Architecture domain layers, Dependency Injection, and the 40 Invariant Rules. |
| 📘 **01** | **[Project Overview & Domain Capabilities](./docs/01_PROJECT_OVERVIEW.md)** | Technical product vision, business core personas, functional modules, and micro-leaf frontend interactive features. |
| 📘 **02** | **[Portfolio Case Study & Engineering Metrics](./docs/02_PORTFOLIO_CASE_STUDY.md)** | Quantifiable metrics, Core Web Vitals optimization, bundle size analysis, and architectural decision records (ADRs). |
| 📘 **03** | **[Dynamic SEO, Social Graph & Public Assets](./docs/03_DYNAMIC_SEO_AND_PUBLIC_ASSETS.md)** | 5 Pillars of Enterprise SEO (7-A Codebase + 7-B External Authority), dynamic OG card generators, JSON-LD, sitemaps, and GSC ownership. |
| 📘 **04** | **[API Integration, Server Actions & Loaders](./docs/04_API_INTEGRATION_AND_LOADERS.md)** | Dual-Ingress Ingress contracts, typed `ActionResult<T>` envelopes, optimistic UI updates (`useOptimistic`), and fail-fast environment validation. |
| 📘 **05** | **[Frontend Features & User Journeys](./docs/05_FRONTEND_FEATURES_AND_USER_JOURNEYS.md)** | Deep-dives into Rich Post editor, dilemma poll voting mechanics, community space layout, and real-time chat integration. |
| 📘 **06** | **[Design System, Tokens & Copy Standards](./docs/06_DESIGN_SYSTEM_AND_UX.md)** | Zero-string copy architecture (`content/copy.json`), semantic color tokens, light/dark dual mode parity, and mobile directional viewport dynamics. |
| 📘 **07** | **[Redis Cache, Locking & Performance Architecture](./docs/07_REDIS_CACHE_AND_PERFORMANCE_ARCHITECTURE.md)** | `RedisCacheService` engine, single-flight stampede protection, ±10% TTL jitter, atomic Lua mutex locks, and sliding window rate limiting. |

---

## 🏛️ System Architecture: The Dual-Ingress BFF Pattern

```mermaid
flowchart TD
    subgraph Clients["User Ingress"]
        Browser["React 19 Web App (Desktop & Mobile)"]
        Postman["QA Suites, Seeding Bots & External Integrations"]
    end

    subgraph BFF["Next.js 14 BFF Layer"]
        SA["Gate 1: React Server Actions (src/actions/*)"]
        REST["Gate 2: Public HTTP REST API (src/app/api/*)"]
        
        subgraph CleanCore["Clean Architecture Domain Core"]
            UseCases["Domain Use Cases & Business Rules"]
            Repos["Repository Interfaces (Ports)"]
        end
        
        SA --> UseCases
        REST --> UseCases
        UseCases --> Repos
    end

    subgraph Infrastructure["Infrastructure Adapters & Storage"]
        Repos --> Prisma["Prisma ORM Adapter"]
        Repos --> Cache["RedisCacheService Adapter"]
        Prisma --> Postgres[("PostgreSQL 16")]
        Cache --> Redis[("Redis 7")]
        UseCases --> Microservices["VibeGrid_Services Microservices Cluster\n(:8001 Auth, :8002 Media, :8005 Realtime)"]
    end
```

---

## 🔬 Automated Testing & Quality Baseline

```bash
# Run 39 automated test suites in band:
npm test -- --runInBand

# Compile-time typecheck:
npx tsc --noEmit

# ESLint Next.js Core Web Vitals audit:
npm run lint
```
- **Automated Test Results:** **39/39 suites, 169/169 tests passing (100% PASS, 0 failures)**.
- **Combined Monorepo Baseline:** **71 test suites, 327 automated tests passing across the entire platform.**
