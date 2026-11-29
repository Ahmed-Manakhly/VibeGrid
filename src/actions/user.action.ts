"use server";

import { getCurrentSession } from "@/lib/auth/server";
import { revalidatePath } from "next/cache";
import { 
    syncUserUseCase, 
    getUserUseCase, 
    toggleFollowUseCase, 
    getSuggestedUsersUseCase,
    searchUsersUseCase,
    profileRepository,
    socialRepository,
    logger
} from "@/shared/infrastructure/di-container";

export async function syncUser() {
    try {
        const session = await getCurrentSession();
        if (!session.isAuthenticated || !session.user) return;
        return await syncUserUseCase.execute(session.user.id, session.user);
    } catch (err) {
        logger.error("Error syncing user", err);
    }
}

export async function getUserById(userId: string) {
    return await getUserUseCase.execute(userId);
}

export async function getDbUserId() {
    const session = await getCurrentSession();
    if (!session.isAuthenticated || !session.user) return null;
    return session.user.id;
}

export async function isCurrentUserPolicyAccepted(): Promise<boolean> {
    const session = await getCurrentSession();
    if (!session.isAuthenticated || !session.user) return false;
    try {
        return profileRepository.isPolicyAccepted
            ? await profileRepository.isPolicyAccepted(session.user.id)
            : false;
    } catch {
        return false;
    }
}

export async function getRandomUsers() {
    try {
        const userId = await getDbUserId();
        if (!userId) return [];
        return await getSuggestedUsersUseCase.execute(userId);
    } catch (err) {
        logger.error("Could not fetch suggested users", err);
        return [];
    }
}

export async function searchUsers(query: string) {
    try {
        if (!query || !query.trim()) return [];
        const currentUserId = await getDbUserId();
        return await searchUsersUseCase.execute(query, 6, currentUserId || undefined);
    } catch (err) {
        logger.error("Error searching users", err, { query });
        return [];
    }
}

export async function toggleFollow(targetUserId: string) {
    try {
        const userId = await getDbUserId();
        if (!userId) return { success: false, error: "Unauthorized" };

        const isPolicyAccepted = await isCurrentUserPolicyAccepted();
        if (!isPolicyAccepted) {
            return {
                success: false,
                requiresPolicy: true,
                error: "Please accept the platform policy to follow creators."
            };
        }
        
        const result = await toggleFollowUseCase.execute(userId, targetUserId);
        
        revalidatePath("/");
        revalidatePath("/explore");
        revalidatePath("/profile/[username]", "page");
        return result;
    } catch (error) {
        logger.error("Error in toggleFollow", error, { targetUserId });
        return { success: false, error: "Error toggling follow" };
    }
}

export interface MentionCandidate {
    id: string;
    name: string | null;
    username: string;
    image: string | null;
    badge?: "Author" | "Commenter" | "Following" | "Developer";
}

export async function getMentionSuggestionsAction(params: {
    query?: string;
    postId?: string;
}): Promise<MentionCandidate[]> {
    try {
        const currentUserId = await getDbUserId();
        if (!socialRepository.getMentionCandidates) return [];
        return await socialRepository.getMentionCandidates({
            currentUserId,
            query: params.query,
            postId: params.postId,
        });
    } catch (err) {
        logger.error("Error in getMentionSuggestionsAction", err);
        return [];
    }
}


