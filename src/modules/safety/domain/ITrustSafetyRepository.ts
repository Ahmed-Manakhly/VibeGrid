export interface UserBlockEntity {
  blockerId: string;
  blockedId: string;
  createdAt: Date;
}

export interface UserReportEntity {
  id: string;
  reporterId: string;
  targetType: 'USER' | 'POST' | 'COMMENT';
  targetId: string;
  reason: string;
  description?: string | null;
  createdAt: Date;
}

export interface BlockedUserProfile {
  id: string;
  name: string | null;
  username: string;
  image: string | null;
  bio: string | null;
  blockedAt: Date;
}

export interface ITrustSafetyRepository {
  blockUser(blockerId: string, blockedId: string): Promise<{ evictedCommunitiesCount: number } | void>;
  unblockUser(blockerId: string, blockedId: string): Promise<void>;
  isBlocked(userA: string, userB: string): Promise<boolean>;
  getBlockedUserIds(userId: string): Promise<string[]>;
  getBlockedUsersWithProfiles?(userId: string): Promise<BlockedUserProfile[]>;
  createReport(data: {
    reporterId: string;
    targetType: 'USER' | 'POST' | 'COMMENT';
    targetId: string;
    reason: string;
    description?: string;
  }): Promise<UserReportEntity>;
  getReports(limit?: number): Promise<UserReportEntity[]>;
}
