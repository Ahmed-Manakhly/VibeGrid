"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Loader2Icon, CheckCheck } from "lucide-react";
import { useEffect, useState, useTransition, useCallback } from "react";
import { useInView } from "react-intersection-observer";
import { useRouter } from "next/navigation";
import { clientLogger } from "@/shared/infrastructure/ClientLogger";
import { useRealtime } from "@/shared/infrastructure/socket/RealtimeProvider";
import { 
  markNotificationsAsRead, 
  markAllNotificationsAsReadAction, 
  deleteNotificationAction, 
  getNotifications 
} from "@/actions/notification.action";
import { toast } from "@/components/ui/toast";
import { t } from "@/lib/copy";
import { NotificationItem, NotificationModel } from "./notifications/NotificationItem";

interface NotificationsListProps {
  initialNotifications: NotificationModel[];
  initialCursor?: string | null;
}

export function NotificationsList({
  initialNotifications,
  initialCursor = null,
}: NotificationsListProps) {
  const [notifications, setNotifications] = useState<NotificationModel[]>(initialNotifications);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isMarkingAll, startMarkingAll] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { ref: observerRef, inView } = useInView();
  const router = useRouter();
  const { latestNotification, setUnreadCount } = useRealtime();

  useEffect(() => {
    setNotifications(initialNotifications);
    setCursor(initialCursor);
  }, [initialNotifications, initialCursor]);

  // Keep realtime unread count in sync with unread notifications in state
  useEffect(() => {
    const unread = notifications.filter((n) => !n.read).length;
    setUnreadCount(unread);
  }, [notifications, setUnreadCount]);

  // Realtime notification sync: when a new notification signal arrives, fetch updated list
  useEffect(() => {
    if (!latestNotification) return;

    const syncNotifications = async () => {
      try {
        const data = await getNotifications({ limit: 12 });
        if (data.success && data.notifications) {
          setNotifications(data.notifications as NotificationModel[]);
          setCursor(data.nextCursor || null);
        }
      } catch (error) {
        clientLogger.error("Failed to sync realtime notifications", error);
      }
    };

    syncNotifications();
  }, [latestNotification]);

  const handleMarkAllAsRead = () => {
    startMarkingAll(async () => {
      try {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnreadCount(0);
        const res = await markAllNotificationsAsReadAction();
        if (res.success) {
          toast.success(t("notifications.toasts.markAllReadSuccess", "All notifications marked as read"));
        } else {
          toast.error(res.error || t("notifications.toasts.markAllReadError", "Failed to mark notifications as read"));
        }
      } catch (err) {
        toast.error(t("notifications.toasts.markAllReadError", "Failed to mark notifications as read"));
      }
    });
  };

  const handleDeleteNotification = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      const res = await deleteNotificationAction(id);
      if (res.success) {
        toast.success(t("notifications.toasts.deleteSuccess", "Notification removed"));
      } else {
        toast.error(res.error || t("notifications.toasts.deleteError", "Failed to delete notification"));
      }
    } catch (err) {
      toast.error(t("notifications.toasts.deleteError", "Failed to delete notification"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleLoadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await getNotifications({ limit: 12, cursor });
      if (data.success && data.notifications) {
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((n) => n.id));
          const fresh = (data.notifications as NotificationModel[]).filter((n) => !existingIds.has(n.id));
          return [...prev, ...fresh];
        });
        setCursor(data.nextCursor || null);
      }
    } catch (err) {
      clientLogger.error("Failed to load older notifications", err, { cursor });
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore]);

  useEffect(() => {
    if (inView && cursor && !loadingMore) {
      handleLoadMore();
    }
  }, [inView, cursor, loadingMore, handleLoadMore]);

  const handleNotificationClick = async (notification: NotificationModel) => {
    if (!notification.read) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n))
      );
      markNotificationsAsRead([notification.id]).catch((err) =>
        clientLogger.error("Failed to mark notification as read", err, { notificationId: notification.id })
      );
    }

    if (notification.type === "COMMUNITY_JOIN" && notification.community?.slug) {
      router.push(`/communities/${notification.community.slug}`);
      return;
    }

    if (notification.type === "FOLLOW") {
      router.push(`/profile/${notification.creator.username}`);
      return;
    }

    const targetPostId = notification.post?.id || (notification as any).postId;
    if (targetPostId) {
      router.push(`/explore/${targetPostId}`);
      return;
    }

    router.push(`/profile/${notification.creator.username}`);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Card className="border border-border/60 bg-card/80 backdrop-blur-xl w-full rounded-2xl shadow-sm overflow-hidden">
      <CardHeader className="border-b bg-card/40 px-3.5 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <CardTitle className="text-sm sm:text-lg font-bold truncate shrink-0">{t("notifications.header.title")}</CardTitle>
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {unreadCount > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllAsRead}
                disabled={isMarkingAll}
                className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg text-[10px] sm:text-xs font-mono font-medium text-primary hover:text-primary hover:bg-primary/10 gap-1 sm:gap-1.5 transition-colors whitespace-nowrap"
              >
                {isMarkingAll ? (
                  <Loader2Icon className="size-3 sm:size-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="size-3 sm:size-3.5" />
                )}
                <span>{t("notifications.actions.markAllRead")}</span>
              </Button>
            ) : (
              <span className="text-[10px] sm:text-xs text-muted-foreground font-mono whitespace-nowrap">
                {t("notifications.emptyDescription") || "All caught up"}
              </span>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[calc(100vh-14rem)]">
          {notifications.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <span className="text-3xl">🔔</span>
              <p className="font-medium text-sm">{t("notifications.empty")}</p>
              <p className="text-xs text-muted-foreground/80">{t("notifications.emptyDescription")}</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onClick={handleNotificationClick}
                onDelete={handleDeleteNotification}
                isDeleting={deletingId === notification.id}
              />
            ))
          )}

          {cursor && (
            <div ref={observerRef} className="p-4 flex justify-center items-center gap-2 text-xs text-muted-foreground font-mono">
              <Loader2Icon className="size-4 animate-spin text-primary" />
              <span>Loading more notifications...</span>
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
export default NotificationsList;
