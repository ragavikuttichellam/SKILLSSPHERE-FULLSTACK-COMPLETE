import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { connectSocket, disconnectSocket, getSocket } from '../api/socket';
import { selectIsAuthenticated } from '../store/slices/authSlice';
import { fetchNotifications, notificationReceived, notificationsCleared } from '../store/slices/notificationSlice';

const TYPE_ICONS = { course: '📚', job: '💼', payment: '💳', certificate: '🏆', community: '👥', system: '🔔' };

/**
 * Mounted once near the root of the app (see App.jsx). Renders nothing —
 * it just owns the socket connection for as long as the user is logged in,
 * and turns `notification:new` events into Redux updates + a toast.
 */
export default function NotificationListener() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    let cancelled = false;

    dispatch(fetchNotifications());

    connectSocket().then((socket) => {
      if (cancelled) return;
      socket.on('notification:new', (notification) => {
        dispatch(notificationReceived(notification));
        toast(`${TYPE_ICONS[notification.type] || '🔔'} ${notification.title}`, { duration: 5000 });
      });
    });

    return () => {
      cancelled = true;
      const socket = getSocket();
      socket?.off('notification:new');
    };
  }, [isAuthenticated, dispatch]);

  // Separate effect purely for the logout transition — tears the socket
  // down and clears stale notification state so a different account
  // logging in on the same tab doesn't briefly see the previous user's data.
  useEffect(() => {
    if (isAuthenticated) return undefined;
    disconnectSocket();
    dispatch(notificationsCleared());
    return undefined;
  }, [isAuthenticated, dispatch]);

  return null;
}
