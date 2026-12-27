import { Bell, CheckCheck, Megaphone } from 'lucide-react';
import { formatRelativeTime } from '../catalog/spots';
import type { UserNotification } from '../types';

interface NotificationsStripProps {
  notifications: UserNotification[];
  onOpenPost: (postId: string | null, notifId: string) => void;
  onMarkAllRead: () => void;
}

export default function NotificationsStrip({
  notifications,
  onOpenPost,
  onMarkAllRead,
}: NotificationsStripProps) {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return null;

  const latest = unread[0];
  const isAnnouncement = latest.type === 'announcement';

  return (
    <div
      className={`border-b px-4 sm:px-6 py-2.5 ${
        isAnnouncement
          ? 'bg-[#FCF6E8] border-[#E8D6B0]'
          : 'bg-[#F3F6F1] border-[#CCD9C4]'
      }`}
    >
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => onOpenPost(latest.postId, latest.id)}
          className={`flex items-center gap-2 text-left min-w-0 ${
            isAnnouncement
              ? 'text-[#4F3913] hover:text-[#1F1A17]'
              : 'text-[#233720] hover:text-[#1F1A17]'
          }`}
        >
          {isAnnouncement ? (
            <Megaphone size={14} className="text-[#9C542B] shrink-0" />
          ) : (
            <Bell size={14} className="text-[#3F5E3A] shrink-0" />
          )}
          <span className="font-semibold shrink-0 tabular-nums">
            {isAnnouncement ? 'Announcement' : `${unread.length} unread:`}
          </span>
          <span className="truncate">{latest.message}</span>
          <span className="text-[#6B625B] shrink-0 hidden md:inline tabular-nums">
            · {formatRelativeTime(latest.createdAt)}
          </span>
        </button>

        <div className="flex items-center gap-4 shrink-0">
          {latest.postId ? (
            <button
              type="button"
              onClick={() => onOpenPost(latest.postId, latest.id)}
              className="font-semibold text-[#3F5E3A] hover:text-[#233720] underline underline-offset-4 whitespace-nowrap"
            >
              View Reply
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenPost(null, latest.id)}
              className={`font-semibold underline underline-offset-4 whitespace-nowrap ${
                isAnnouncement
                  ? 'text-[#9C542B] hover:text-[#6B3719]'
                  : 'text-[#3F5E3A] hover:text-[#233720]'
              }`}
            >
              Open Inbox
            </button>
          )}
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-[#6B625B] hover:text-[#1F1A17] whitespace-nowrap"
          >
            <CheckCheck size={13} />
            <span>Mark read</span>
          </button>
        </div>
      </div>
    </div>
  );
}
