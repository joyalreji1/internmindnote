import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { NotificationItem } from '@/types';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';

export const StudentNotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.getNotifications(0, 50);
      const list = res.content || res || [];
      setNotifications(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // Ignored
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Ignored
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Notifications Desk"
        subtitle="Official alerts regarding your internship applications and interview updates"
        icon={Bell}
        badge={unreadCount > 0 ? `${unreadCount} Unread` : 'All Caught Up'}
        actions={
          unreadCount > 0 ? (
            <button onClick={handleMarkAllRead} className="portal-btn portal-btn-secondary">
              <CheckCheck className="w-4 h-4 text-blue-600" />
              <span>Mark All as Read</span>
            </button>
          ) : undefined
        }
      />

      <div className="portal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th className="w-16 text-center">Status</th>
                <th>Alert Title</th>
                <th>Notification Details</th>
                <th>Timestamp</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Retrieving student notifications...</span>
                    </div>
                  </td>
                </tr>
              ) : notifications.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      icon={Bell}
                      title="No notifications yet"
                      description="Updates on your internship applications and interviews will appear here."
                    />
                  </td>
                </tr>
              ) : (
                notifications.map((n) => (
                  <tr key={n.id} className={n.isRead ? 'bg-white' : 'bg-blue-50/40'}>
                    <td className="text-center">
                      {n.isRead ? (
                        <span className="inline-block w-2 h-2 rounded-full bg-slate-300" title="Read" />
                      ) : (
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-600" title="Unread" />
                      )}
                    </td>
                    <td className="font-semibold text-navy-900 whitespace-nowrap">{n.title}</td>
                    <td className="text-xs text-slate-600">{n.message}</td>
                    <td className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(n.createdAt).toLocaleString()}
                    </td>
                    <td className="text-right">
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.id)}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs"
                        >
                          Mark Read
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
