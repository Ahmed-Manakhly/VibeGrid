import React from "react";
import {
  HeartIcon,
  MessageCircleIcon,
  UserPlusIcon,
  Users,
  BarChart3,
  Clock,
  CornerDownRight,
  Repeat,
  CheckCircle2,
  AtSign,
} from "lucide-react";

export function NotificationBadge({ type }: { type: string }) {
  switch (type) {
    case "LIKE":
    case "COMMENT_LIKE":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-rose-600 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <HeartIcon className="size-3 fill-current" />
        </span>
      );
    case "COMMENT":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-emerald-600 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <MessageCircleIcon className="size-3 fill-current" />
        </span>
      );
    case "REPLY":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-indigo-600 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <CornerDownRight className="size-3 stroke-[2.5]" />
        </span>
      );
    case "REGRID":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-sky-500 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <Repeat className="size-3 stroke-[2.5]" />
        </span>
      );
    case "SOLUTION_ACCEPTED":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-emerald-500 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <CheckCircle2 className="size-3 stroke-[2.5]" />
        </span>
      );
    case "MENTION":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-blue-500 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <AtSign className="size-3 stroke-[2.5]" />
        </span>
      );
    case "FOLLOW":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-amber-500 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <UserPlusIcon className="size-3 stroke-[2.5]" />
        </span>
      );
    case "COMMUNITY_JOIN":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-primary text-primary-foreground shadow-md ring-2 ring-background flex items-center justify-center">
          <Users className="size-3 stroke-[2.5]" />
        </span>
      );
    case "POLL_VOTE":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-violet-600 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <BarChart3 className="size-3 stroke-[2.5]" />
        </span>
      );
    case "POLL_EXPIRED":
      return (
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-amber-500 text-white shadow-md ring-2 ring-background flex items-center justify-center">
          <Clock className="size-3 stroke-[2.5]" />
        </span>
      );
    default:
      return null;
  }
}
