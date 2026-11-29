import { IProfileRepository } from "../domain/IProfileRepository";

export interface ExportUserDataResult {
  username: string;
  filename: string;
  bundle: Record<string, any>;
}

/**
 * Use case for exporting a user's full account data bundle (GDPR Article 20 / FR-AUTH-7).
 */
export class ExportUserDataUseCase {
  constructor(private readonly profileRepository: IProfileRepository) {}

  async execute(userId: string): Promise<ExportUserDataResult> {
    if (!userId) {
      throw new Error("User ID is required");
    }

    if (!this.profileRepository.getFullExportData) {
      throw new Error("Profile repository does not support full data export");
    }

    const userData = await this.profileRepository.getFullExportData(userId);
    if (!userData) {
      throw new Error("User not found");
    }

    const bundle = {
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
        likedPostIds: userData.likes.map((l: any) => ({ postId: l.postId, likedAt: l.createdAt })),
        bookmarkedPostIds: userData.bookmarks.map((b: any) => ({ postId: b.postId, savedAt: b.createdAt })),
      },
      socialGraph: {
        followingCount: userData.following.length,
        following: userData.following.map((f: any) => ({
          userId: f.following.id,
          username: f.following.username,
          name: f.following.name,
          followedAt: f.createdAt,
        })),
        followersCount: userData.followers.length,
        followers: userData.followers.map((f: any) => ({
          userId: f.follower.id,
          username: f.follower.username,
          name: f.follower.name,
          followedAt: f.createdAt,
        })),
      },
      communities: userData.communityMemberships.map((c: any) => ({
        id: c.community.id,
        name: c.community.name,
        slug: c.community.slug,
        role: c.role,
        joinedAt: c.joinedAt,
      })),
      interests: userData.interests.map((i: any) => ({
        id: i.category.id,
        name: i.category.name,
        slug: i.category.slug,
      })),
    };

    return {
      username: userData.username,
      filename: `vibegrid_export_${userData.username}_${Date.now()}.json`,
      bundle,
    };
  }
}
