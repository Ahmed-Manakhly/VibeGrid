import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { Bell } from "lucide-react";

export default function NotificationsLoading() {
  const skeletonItems = Array.from({ length: 6 }, (_, i) => i);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="ACTIVITY LOG"
        title="Notifications"
        subtitle="Stay updated on likes, comments, and mentions from fellow developers."
        icon={Bell}
      />

      <div className="space-y-3">
        {skeletonItems.map((index) => (
          <div
            key={index}
            className="flex items-start gap-4 p-4 rounded-xl border border-border/40 bg-card/40 backdrop-blur-sm"
          >
            <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-2.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
