import { generateFeedUseCase, createVibeUseCase, logger } from "@/shared/infrastructure/di-container";
import { NextRequest, NextResponse } from "next/server";
import { ExplorePostsCriteria } from "@/modules/vibe/domain/ExplorePostsCriteria";
import { getCurrentSession } from "@/lib/auth/server";
import { checkRateLimit } from "@/shared/infrastructure/http/rate-limiter";
import { CreatePostSchema } from "@/shared/infrastructure/http/dto/posts.dto";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const rateLimit = await checkRateLimit(request, {
      keyPrefix: 'rate_limit:posts:get',
      windowSeconds: 60,
      maxRequests: 120,
    });
    if (!rateLimit.allowed && rateLimit.response) {
      return rateLimit.response;
    }

    const { searchParams } = new URL(request.url);
    const session = await getCurrentSession();
    const userId = session.isAuthenticated && session.user ? session.user.id : undefined;

    // IDOR Defense 1: Enforce viewer ownership on bookmarked posts
    const requestedBookmarkUser = searchParams.get("bookmarkedByUserId");
    let bookmarkedByUserId: string | undefined = undefined;

    if (requestedBookmarkUser) {
      if (!userId) {
        return NextResponse.json({ error: "Authentication required to view bookmarks" }, { status: 401 });
      }
      if (requestedBookmarkUser !== userId) {
        return NextResponse.json({ error: "Access denied: cannot view another user's bookmarks" }, { status: 403 });
      }
      bookmarkedByUserId = userId;
    }

    // IDOR Defense 2: Validate community existence and private membership
    const requestedCommunityId = searchParams.get("communityId") || undefined;
    let allowedCommunityIds: string[] | undefined = undefined;

    const { communityRepository } = await import("@/shared/infrastructure/di-container");

    if (requestedCommunityId) {
      const community = await communityRepository.findById(requestedCommunityId, userId);
      if (!community) {
        return NextResponse.json({ error: "Community not found" }, { status: 404 });
      }
      if (community.isPrivate && !community.isMember) {
        return NextResponse.json({ error: "Access denied: private community membership required" }, { status: 403 });
      }
    } else {
      if (userId) {
        const userGuilds = await communityRepository.getUserCommunities(userId);
        allowedCommunityIds = userGuilds.map((g) => g.id);
      } else {
        allowedCommunityIds = [];
      }
    }
    
    const params: ExplorePostsCriteria = {
      cursor: searchParams.get("cursor") || undefined,
      tag: searchParams.get("tag") || undefined,
      category: searchParams.get("category") || undefined,
      vibe: searchParams.get("vibe") || undefined,
      search: searchParams.get("search") || undefined,
      bookmarkedByUserId,
      communityId: requestedCommunityId,
      allowedCommunityIds,
      userId,
      limit: searchParams.has("limit") ? Number(searchParams.get("limit")) : undefined,
    };

    const result = await generateFeedUseCase.execute(params);
    
    return NextResponse.json(result);
  } catch (error: any) {
    logger.error("Error generating feed", error, { path: "/api/posts" });
    return NextResponse.json({ error: "Failed to fetch posts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimit = await checkRateLimit(request, {
      keyPrefix: 'rate_limit:posts:create',
      windowSeconds: 60,
      maxRequests: 30,
    });
    if (!rateLimit.allowed && rateLimit.response) {
      return rateLimit.response;
    }

    const session = await getCurrentSession();
    if (!session.isAuthenticated || !session.user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const parseResult = CreatePostSchema.safeParse(body);
    if (!parseResult.success) {
      const errorMsg = parseResult.error.errors.map((e) => e.message).join(", ");
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const {
      content,
      mediaUrl,
      imageUrl,
      image,
      mediaType,
      tags,
      mood,
      categoryId,
      vibeId,
      techContext,
      postType,
      poll,
      quotedPostId,
      communityId,
    } = parseResult.data;

    const targetMediaUrl = mediaUrl || imageUrl || image;

    const parsedMediaType = mediaType ? (String(mediaType).toUpperCase() as any) : undefined;

    const parsedPostType = postType === "DEFAULT" ? "STANDARD" : (postType === "POLL" ? "DILEMMA_POLL" : postType);

    const result = await createVibeUseCase.execute(
      content || "",
      targetMediaUrl || undefined,
      parsedMediaType,
      session.user.id,
      tags,
      mood,
      categoryId,
      vibeId,
      techContext,
      parsedPostType,
      poll,
      quotedPostId,
      communityId
    );

    if (!result.success) {
      const errMsg =
        result.error instanceof Error
          ? result.error.message
          : typeof result.error === "string"
          ? result.error
          : JSON.stringify(result.error) || "Failed to create post";
      return NextResponse.json({ error: errMsg }, { status: 400 });
    }

    return NextResponse.json({ success: true, post: result.value }, { status: 201 });
  } catch (error: any) {
    logger.error("Error creating vibe post", error, { path: "/api/posts" });
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}
