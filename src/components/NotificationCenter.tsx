import { useEffect, useRef, useState } from 'react';
import { Bell, Check, Trash2 } from 'lucide-react';
import type { AppNotification } from '../types';
import { formatRelativeTimestamp } from '../utils/validation';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from '../services/gameService';
import { useAuth } from '../context/AuthContext';

export function NotificationCenter() {
  const { userProfile } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userProfile?.uid) {
      setNotifications([]);
      return;
    }
    const unsub = subscribeToNotifications(userProfile.uid, setNotifications);
    return () => unsub();
  }, [userProfile?.uid]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label={`Notifications (${unreadCount} unread)`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1 font-mono text-[10px] font-bold tabular-nums text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Notifications
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead(notifications)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
              >
                <Check className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Match invites, player joins, and schedule updates appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-3 px-4 py-3 ${
                    item.isRead
                      ? 'bg-white dark:bg-slate-900'
                      : 'bg-emerald-50/50 dark:bg-emerald-950/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.isRead) markNotificationRead(item.id);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                      {item.message}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {item.type.replace('_', ' ')} · {formatRelativeTimestamp(item.createdAt)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotification(item.id)}
                    className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
