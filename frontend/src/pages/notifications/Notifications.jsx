import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/DashboardLayout';
import {
  fetchNotifications,
  markAllNotificationsRead,
  selectNotifications,
  selectNotificationsStatus,
  selectUnreadCount,
} from '../../store/slices/notificationSlice';

const TYPE_ICONS = { course: '📚', job: '💼', payment: '💳', certificate: '🏆', community: '👥', system: '🔔' };

export default function Notifications() {
  const dispatch = useDispatch();
  const notifications = useSelector(selectNotifications);
  const status = useSelector(selectNotificationsStatus);
  const unread = useSelector(selectUnreadCount);

  // NotificationListener (mounted at the app root) already fetches on
  // login, but this covers arriving here directly with a stale/empty slice
  // (e.g. a hard refresh landing straight on this route).
  useEffect(() => {
    if (status === 'idle') dispatch(fetchNotifications());
  }, [status, dispatch]);

  const markAllRead = async () => {
    try {
      await dispatch(markAllNotificationsRead()).unwrap();
      toast.success('All marked as read');
    } catch (err) {
      toast.error(err || 'Failed to mark notifications as read.');
    }
  };

  const timeAgo = (date) => {
    const s = Math.floor((new Date() - new Date(date)) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  return (
    <DashboardLayout>
      <div className="p-6 text-white max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold">Notifications 🔔</h1>
            <p className="text-gray-400 text-sm mt-1">{unread} unread</p>
          </div>
          {unread > 0 && (
            <button onClick={markAllRead}
              className="text-xs border border-[#2E2E44] hover:border-primary text-gray-400 hover:text-primary px-4 py-2 rounded-xl transition">
              Mark all read
            </button>
          )}
        </div>

        {status === 'loading' && notifications.length === 0 && <p className="text-gray-400 text-sm">Loading…</p>}

        {status !== 'loading' && notifications.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🔕</div>
            <p className="text-gray-400">No notifications yet.</p>
            <p className="text-gray-500 text-sm mt-1">We&apos;ll notify you about course updates, jobs, and more.</p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {notifications.map(n => (
            <div key={n._id}
              className={`flex items-start gap-3 p-4 rounded-2xl border transition ${
                n.isRead ? 'bg-[#1E1E2E] border-[#2E2E44]' : 'bg-[#1A0D3D]/40 border-primary/30 border-l-4 border-l-primary'
              }`}>
              <div className="text-xl shrink-0">{TYPE_ICONS[n.type] || '🔔'}</div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm mb-0.5">{n.title}</div>
                <div className="text-gray-400 text-sm">{n.message}</div>
                {n.link && (
                  <a href={n.link} className="text-xs text-primary hover:underline mt-1 block">View →</a>
                )}
              </div>
              <div className="text-xs text-gray-500 shrink-0">{timeAgo(n.createdAt)}</div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
