import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/server";
import { prisma } from "@/shared/infrastructure/prisma";
import { logger } from "@/shared/infrastructure/di-container";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session.isAuthenticated || !session.user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const userId = session.user.id;

    // Fetch full GDPR account portability bundle
    const userData = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        bio: true,
        image: true,
        location: true,
        website: true,
        techStack: true,
        developerLinks: true,
        role: true,
        isPolicyAccepted: true,
        policyAcceptedAt: true,
        createdAt: true,
        updatedAt: true,
        posts: {
          select: {
            id: true,
            content: true,
            mediaUrl: true,
            mediaType: true,
            postType: true,
            categoryId: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
        comments: {
          select: {
            id: true,
            content: true,
            postId: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
        likes: {
          select: {
            id: true,
            postId: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
        bookmarks: {
          select: {
            id: true,
            postId: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
        following: {
          select: {
            following: {
              select: {
                id: true,
                username: true,
                name: true,
              },
            },
            createdAt: true,
          },
        },
        followers: {
          select: {
            follower: {
              select: {
                id: true,
                username: true,
                name: true,
              },
            },
            createdAt: true,
          },
        },
        interests: {
          select: {
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        communityMemberships: {
          select: {
            role: true,
            community: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            joinedAt: true,
          },
        },
      },
    });

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const exportBundle = {
      complianceStandard: "GDPR Article 20 / FR-AUTH-7 (Right to Data Portability)",
      exportedAt: new Date().toISOString(),
      profile: {
        id: userData.id,
        email: userData.email,
        username: userData.username,
        name: userData.name,
        bio: userData.bio,
        image: userData.image,
        location: userData.location,
        website: userData.website,
        techStack: userData.techStack,
        developerLinks: userData.developerLinks,
        role: userData.role,
        isPolicyAccepted: userData.isPolicyAccepted,
        policyAcceptedAt: userData.policyAcceptedAt,
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt,
      },
      content: {
        totalPosts: userData.posts.length,
        posts: userData.posts,
        totalComments: userData.comments.length,
        comments: userData.comments,
      },
      engagement: {
        likedPostIds: userData.likes.map((l) => ({ postId: l.postId, likedAt: l.createdAt })),
        bookmarkedPostIds: userData.bookmarks.map((b) => ({ postId: b.postId, savedAt: b.createdAt })),
      },
      socialGraph: {
        followingCount: userData.following.length,
        following: userData.following.map((f) => ({
          userId: f.following.id,
          username: f.following.username,
          name: f.following.name,
          followedAt: f.createdAt,
        })),
        followersCount: userData.followers.length,
        followers: userData.followers.map((f) => ({
          userId: f.follower.id,
          username: f.follower.username,
          name: f.follower.name,
          followedAt: f.createdAt,
        })),
      },
      communities: userData.communityMemberships.map((c) => ({
        id: c.community.id,
        name: c.community.name,
        slug: c.community.slug,
        role: c.role,
        joinedAt: c.joinedAt,
      })),
      interests: userData.interests.map((i) => ({
        id: i.category.id,
        name: i.category.name,
        slug: i.category.slug,
      })),
    };

    return new NextResponse(JSON.stringify(exportBundle, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="vibegrid_export_${userData.username}_${Date.now()}.json"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error: any) {
    logger.error("Failed to generate user data export bundle", error, { path: "/api/user/export" });
    return NextResponse.json({ error: "Failed to generate account data export" }, { status: 500 });
  }
}
