export interface IProfileRepository {
  getProfileByUsername(username: string): Promise<any | null>;
  getUserById?(id: string): Promise<{ id: string; username: string } | null>;
  getBasicUser?(id: string): Promise<{ id: string; name: string | null; username: string; image: string | null } | null>;
  isPolicyAccepted?(userId: string): Promise<boolean>;
  getFullExportData?(userId: string): Promise<any | null>;
  updateProfile(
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
  ): Promise<any | null>;
}
