import React, { useEffect, useState, useRef } from 'react';
import { notificationAPI } from '../../services/api';
import { Bell, BellOff, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const typeColors = {
  info: 'bg-blue-50 border-l-blue-500',
  success: 'bg-green-50 border-l-green-500',
  warning: 'bg-yellow-50 border-l-yellow-500',
  danger: 'bg-red-50 border-l-red-500',
};

const NotificationDropdown = ({ onClose }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const ref = useRef(null);

  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        const res = await notificationAPI.getAll();
        setNotifications(res.data.data.notifications || []);
        setUnreadCount(res.data.data.unreadCount || 0);
      } catch {}
      setLoading(false);
    };
    fetchNotifs();

    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const markAllRead = async () => {
    await notificationAPI.markAllRead();
    setNotifications((n) => n.map((x) => ({ ...x, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <div ref={ref} className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="font-semibold text-gray-800">Notifications</h3>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
            <Check className="h-3 w-3" /> Mark all read
          </button>
        )}
      </div>
      <div className="max-h-80 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-gray-500 text-sm">Loading...</div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center">
            <BellOff className="h-8 w-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No notifications</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              className={`px-4 py-3 border-l-4 ${typeColors[n.type] || 'bg-gray-50 border-l-gray-300'} ${!n.isRead ? 'opacity-100' : 'opacity-60'} border-b border-gray-50`}
            >
              <p className="text-sm font-medium text-gray-800">{n.title}</p>
              <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{n.message}</p>
              <p className="text-xs text-gray-400 mt-1">
                {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationDropdown;
