import { PrismaClient } from "@prisma/client";
import { IProfileRepository } from "../domain/IProfileRepository";

export class PrismaProfileRepository implements IProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getProfileByUsername(usernameOrId: string): Promise<any | null> {
    return await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: usernameOrId },
          { id: usernameOrId },
        ],
      },
      select: {
        id: true,
        email: true,
        role: true,
        name: true,
        username: true,
        bio: true,
        image: true,
        location: true,
        website: true,
        techStack: true,
        developerLinks: true,
        isPolicyAccepted: true,
        createdAt: true,
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true,
          },
        },
      },
    });
  }

  async getUserById(id: string): Promise<{ id: string; username: string } | null> {
    return await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true },
    });
  }

  async getBasicUser(id: string): Promise<{ id: string; name: string | null; username: string; image: string | null } | null> {
    return await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, username: true, image: true },
    });
  }

  async isPolicyAccepted(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isPolicyAccepted: true },
    });
    return Boolean(user?.isPolicyAccepted);
  }

  async getFullExportData(userId: string): Promise<any | null> {
    return await this.prisma.user.findUnique({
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
  }

  async updateProfile(
    userId: string,
    data: {
      name?: string;
      username?: string;
      bio?: string;
      location?: string;
      website?: string;
      image?: string;
      avatarMediaId?: string;
      techStack?: any;
      developerLinks?: any;
      isPolicyAccepted?: boolean;
      policyAcceptedAt?: Date;
    }
  ): Promise<any | null> {
    return await this.prisma.user.update({
      where: { id: userId },
      data,
    });
  }

}
