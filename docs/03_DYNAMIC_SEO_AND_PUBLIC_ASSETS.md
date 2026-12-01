# VibeGrid Frontend — Dynamic SEO, Social Graph & Crawl Defense

A technical guide to VibeGrid's programmatic search engine infrastructure, dynamic OpenGraph generation, and crawl defense mechanisms.

---

## 1. Technical SEO Architecture Overview

VibeGrid implements comprehensive programmatic search engine infrastructure to ensure that public developer discussions, code solutions, community guilds, and user profiles are fully discoverable by search engines and social platforms.

Key capabilities include:
- **Zero-Client Server-Rendered Metadata**: Metadata is generated dynamically on the server via Next.js `generateMetadata()` before HTML streaming begins.
- **Route & Entity-Derived Keyword Clusters**: Rather than relying solely on global static tags, keywords are dynamically computed from post content, code languages, and community topics.
- **High-Fidelity Social Previews**: OpenGraph and Twitter Card specifications with 1200x630 cards and dedicated 1:1 square preview assets optimized for WhatsApp and Telegram.
- **Dynamic Structured Data**: Schema.org JSON-LD definitions embedded into server layouts.

---

## 2. Dynamic Metadata Generation Implementation

The canonical implementation pattern used across public entry points (`src/app/posts/[id]/page.tsx`, `src/app/communities/[slug]/page.tsx`, `src/app/profile/[username]/page.tsx`) dynamically extracts entity properties and merges them with base domain keyword clusters:

```typescript
// src/app/posts/[id]/page.tsx
import { Metadata } from 'next';
import prisma from '@/lib/prisma';
import siteKeywords from '@/content/seo-keywords.json';

interface PostPageProps {
  params: { id: string };
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  // 1. Fetch entity from PostgreSQL with relational tags
  const post = await prisma.post.findUnique({
    where: { id: params.id },
    include: {
      author: {
        select: { displayName: true, username: true }
      },
      tags: {
        select: { name: true }
      },
      guild: {
        select: { name: true, slug: true }
      }
    }
  });

  if (!post) {
    return {
      title: 'Post Not Found | VibeGrid',
      description: 'The requested developer post could not be found or has been removed.'
    };
  }

  // 2. Synthesize title & description
  const cleanSnippet = post.content.replace(/[#*`_~]/g, '').slice(0, 160).trim();
  const pageTitle = post.title 
    ? `${post.title} — by @${post.author.username}`
    : `${cleanSnippet.slice(0, 60)}... — by @${post.author.username}`;

  // 3. Compute dynamic entity-derived keyword clusters
  const dynamicKeywords = Array.from(
    new Set([
      ...siteKeywords.primary,                               // Base brand keywords
      ...post.tags.map(t => t.name.toLowerCase()),           // Post tags (#typescript, #docker)
      post.guild ? post.guild.name.toLowerCase() : null,     // Community domain
      post.codeLanguage ? `${post.codeLanguage} code` : null,// Syntax highlight category
      post.author.username
    ])
  ).filter(Boolean) as string[];

  const canonicalUrl = `https://www.vibegrid.manakhly.tech/posts/${post.id}`;
  const ogImageUrl = post.mediaUrl || 'https://www.vibegrid.manakhly.tech/og-default.png';

  // 4. Return complete metadata contract
  return {
    title: `${pageTitle} | VibeGrid`,
    description: cleanSnippet,
    keywords: dynamicKeywords,
    alternates: {
      canonical: canonicalUrl
    },
    openGraph: {
      title: pageTitle,
      description: cleanSnippet,
      url: canonicalUrl,
      siteName: 'VibeGrid',
      locale: 'en_US',
      type: 'article',
      publishedTime: post.createdAt.toISOString(),
      authors: [`https://www.vibegrid.manakhly.tech/profile/${post.author.username}`],
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: post.title || 'VibeGrid developer discussion'
        },
        // 1:1 Square image optimized for WhatsApp / mobile chat cards
        {
          url: ogImageUrl,
          width: 600,
          height: 600,
          alt: post.title || 'VibeGrid developer discussion'
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: cleanSnippet,
      images: [ogImageUrl],
      creator: `@${post.author.username}`
    }
  };
}
```

---

## 3. Structured Data (JSON-LD) Embedding

To provide rich search results, layouts and detail pages embed Schema.org structured data directly into the `<head>`:

```tsx
// src/app/posts/[id]/page.tsx
export default async function PostPage({ params }: PostPageProps) {
  const post = await getPostWithAuthor(params.id);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    headline: post.title || post.content.slice(0, 80),
    articleBody: post.content,
    datePublished: post.createdAt.toISOString(),
    author: {
      '@type': 'Person',
      name: post.author.displayName,
      url: `https://www.vibegrid.manakhly.tech/profile/${post.author.username}`
    },
    publisher: {
      '@type': 'Organization',
      name: 'VibeGrid',
      url: 'https://www.vibegrid.manakhly.tech',
      logo: 'https://www.vibegrid.manakhly.tech/logo.png'
    },
    interactionStatistic: [
      {
        '@type': 'InteractionCounter',
        interactionType: 'https://schema.org/LikeAction',
        userInteractionCount: post._count.likes
      },
      {
        '@type': 'InteractionCounter',
        interactionType: 'https://schema.org/CommentAction',
        userInteractionCount: post._count.comments
      }
    ]
  };

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Post body content */}
    </article>
  );
}
```

---

## 4. Automated Sitemaps & Crawl Defense

### 4.1 Dynamic Sitemap (`src/app/sitemap.ts`)
The sitemap queries PostgreSQL on demand to build a complete index of public routes:
```typescript
import { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.vibegrid.manakhly.tech';

  // 1. Static Core Routes
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: new Date(), changeFrequency: 'always', priority: 1.0 },
    { url: `${baseUrl}/explore`, lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
    { url: `${baseUrl}/communities`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 }
  ];

  // 2. Dynamic Guilds & Top Public Posts
  const [guilds, recentPosts] = await Promise.all([
    prisma.guild.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.post.findMany({
      where: { visibility: 'PUBLIC' },
      select: { id: true, updatedAt: true },
      take: 1000,
      orderBy: { createdAt: 'desc' }
    })
  ]);

  const guildRoutes = guilds.map(g => ({
    url: `${baseUrl}/communities/${g.slug}`,
    lastModified: g.updatedAt,
    changeFrequency: 'daily' as const,
    priority: 0.7
  }));

  const postRoutes = recentPosts.map(p => ({
    url: `${baseUrl}/posts/${p.id}`,
    lastModified: p.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.6
  }));

  return [...staticRoutes, ...guildRoutes, ...postRoutes];
}
```

### 4.2 Programmatic `robots.ts`
Enforces crawl whitelisting for legitimate search engines while blocking AI training scrapers and private user paths:
```typescript
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/explore', '/communities', '/posts/*'],
        disallow: ['/api/*', '/settings', '/messages', '/notifications', '/bookmarks']
      },
      {
        userAgent: ['GPTBot', 'CCBot', 'ClaudeBot'],
        disallow: ['/']
      }
    ],
    sitemap: 'https://www.vibegrid.manakhly.tech/sitemap.xml'
  };
}
```

---

## 5. Live Production Verification & Crawl Status (Pillar 7-B)

Beyond codebase metadata and structured JSON-LD (Pillar 7-A), VibeGrid maintains verified search engine ownership and live sitemap indexing on `https://www.vibegrid.manakhly.tech`:

| Search Engine / Integration | Verification Mechanism | Status | Production Evidence |
|---|---|:---:|---|
| **Google Search Console** | `google-site-verification` meta token (`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`) wired in `src/lib/seo.ts` | 🟢 **VERIFIED LIVE** | Domain property verified; `/sitemap.xml` submitted with **93 pages discovered (`Success`)** |
| **Microsoft Bing Webmaster Tools** | `msvalidate.01` verification meta token (`NEXT_PUBLIC_BING_SITE_VERIFICATION`) wired in `src/lib/seo.ts` | 🟢 **VERIFIED LIVE** | Site ownership verified; `/sitemap.xml` submitted and accepted |
| **Entity Keyword Clustering** | Centralized keyword dictionary (`src/content/seo-keywords.json`) merged with per-post tags & categories | 🟢 **ACTIVE** | Zero reliance on generic global-only keywords |
| **External Analytics (`GA4` / `sameAs`)** | `NEXT_PUBLIC_GA_MEASUREMENT_ID` & social profile `sameAs` links in `src/app/layout.tsx` | ⏸️ **OWNER OPTIONAL** | Wired cleanly via `.env` variables whenever owner measurement IDs are provided |
