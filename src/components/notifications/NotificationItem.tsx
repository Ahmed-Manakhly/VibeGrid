import React from "react";
import Link from "next/link";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { Loader2Icon, Trash2 } from "lucide-react";
import { TruncatedLinkifiedText } from "@/components/TruncatedLinkifiedText";
import { NotificationBadge } from "./NotificationBadge";

export type NotificationModel = {
  id: string;
  type: string;
  read: boolean;
  createdAt: Date | string;
  creator: {
    id: string;
    name: string | null;
    username: string;
    image: string | null;
  };
  post?: {
    id: string;
    content: string;
    image: string | null;
  } | null;
  comment?: {
    id: string;
    content: string;
  } | null;
  community?: {
    id: string;
    name: string;
    slug: string;
    avatarUrl: string | null;
  } | null;
};

export interface NotificationItemProps {
  notification: NotificationModel;
  onClick?: (notification: NotificationModel) => void;
  onDelete?: (e: React.MouseEvent, notificationId: string) => void;
  isDeleting?: boolean;
}

function getNotificationActionLabel(notification: NotificationModel): string {
  switch (notification.type) {
    case "LIKE":
      return "liked your vibe";
    case "COMMENT_LIKE":
      return "liked your comment";
    case "FOLLOW":
      return "started tuning in to your vibe";
    case "COMMENT":
      return "commented on your vibe";
    case "REPLY":
      return "replied to your comment";
    case "REGRID":
      return "re-gridded your vibe";
    case "SOLUTION_ACCEPTED":
      return "marked your answer as the verified solution! 🏆";
    case "MENTION":
      return notification.comment ? "mentioned you in a comment" : "mentioned you in a vibe";
    case "COMMUNITY_JOIN":
      return `joined your guild ${notification.community?.name ? `"${notification.community.name}"` : ""}`;
    case "POLL_VOTE":
      return "voted in your tech dilemma poll";
    case "POLL_EXPIRED":
      return "your tech dilemma poll has closed. Tap to view final results!";
    default:
      return "commented on your vibe";
  }
}

export function NotificationItem({
  notification,
  onClick,
  onDelete,
  isDeleting = false,
}: NotificationItemProps) {
  const hasPostPreview =
    notification.post &&
    [
      "LIKE",
      "COMMENT",
      "COMMENT_LIKE",
      "REPLY",
      "REGRID",
      "SOLUTION_ACCEPTED",
      "MENTION",
      "POLL_VOTE",
      "POLL_EXPIRED",
    ].includes(notification.type);

  const hasCommentPreview =
    ["COMMENT", "REPLY", "COMMENT_LIKE", "SOLUTION_ACCEPTED"].includes(notification.type) ||
    (notification.type === "MENTION" && !!notification.comment);

  return (
    <div
      onClick={() => onClick?.(notification)}
      className={`flex items-start gap-3.5 p-4 border-b border-border/40 hover:bg-accent/10 transition-all cursor-pointer relative ${
        !notification.read
          ? "bg-accent/10 hover:bg-accent/15 border-l-4 border-l-primary"
          : "border-l-4 border-l-transparent hover:bg-muted/30"
      }`}
    >
      <div className="relative shrink-0 mt-0.5">
        <Link
          href={`/profile/${notification.creator.username}`}
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          className="block hover:opacity-85 transition-opacity"
          title={`View @${notification.creator.username}'s profile`}
        >
          <Avatar className="size-10 border border-border/60">
            <AvatarImage
              src={notification.creator.image ?? "/avatar.png"}
              alt={notification.creator.name ?? notification.creator.username}
            />
          </Avatar>
        </Link>
        <NotificationBadge type={notification.type} />
      </div>

      <div className="flex-1 space-y-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs sm:text-sm text-foreground leading-snug">
            <Link
              href={`/profile/${notification.creator.username}`}
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
              className="font-bold hover:underline hover:text-primary transition-colors inline"
            >
              {notification.creator.name ?? notification.creator.username}
            </Link>{" "}
            <span className="text-muted-foreground">{getNotificationActionLabel(notification)}</span>
          </p>
          {!notification.read && (
            <span className="size-2.5 rounded-full bg-primary shrink-0 mt-1 ring-2 ring-background animate-pulse" />
          )}
        </div>

        {hasPostPreview && notification.post && (
          <div className="space-y-1.5">
            <div className="text-xs text-muted-foreground rounded-xl p-2.5 bg-muted/40 border border-border/40 hover:bg-muted/60 transition-colors">
              <TruncatedLinkifiedText
                text={notification.post.content}
                limit={140}
                className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
              />
            </div>
            {hasCommentPreview && notification.comment && (
              <div className="text-xs p-2.5 bg-primary/10 border border-primary/20 rounded-xl text-foreground font-medium">
                <TruncatedLinkifiedText
                  text={notification.comment.content}
                  limit={160}
                  className="text-xs text-foreground font-medium leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]"
                />
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-0.5">
          <p className="text-[11px] text-muted-foreground font-mono" suppressHydrationWarning>
            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
          </p>

          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => onDelete(e, notification.id)}
              disabled={isDeleting}
              className="size-7 rounded-lg text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors"
              title="Remove notification"
            >
              {isDeleting ? (
                <Loader2Icon className="size-3.5 animate-spin text-destructive" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
