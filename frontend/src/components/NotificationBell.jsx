import React, { useState, useEffect, useRef } from 'react';
import { Bell, AlertTriangle, ArrowRightLeft, Clock, CheckCircle2 } from 'lucide-react';
import { notificationApi } from '../api/notificationApi';
import { formatRelative } from '../utils/date';

export function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      const data = await notificationApi.getMyNotifications();
      setNotifications(data);
    } catch (err) {
      // User might be logged out or network error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications periodically every 30s as a secondary sync to WS
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getIcon = (message) => {
    const text = message.toLowerCase();
    if (text.includes('reassigned') || text.includes('moved')) {
      return <ArrowRightLeft className="w-4 h-4 text-amber-400" />;
    }
    if (text.includes('overstay') || text.includes('ended')) {
      return <AlertTriangle className="w-4 h-4 text-rose-400" />;
    }
    if (text.includes('confirmed') || text.includes('success')) {
      return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    }
    return <Clock className="w-4 h-4 text-blue-400" />;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifications();
        }}
        className="relative p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-blue-400 border border-slate-800 transition"
        title="Notifications"
      >
        <Bell className="w-5 h-5" />
        {notifications.length > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-slate-950 font-mono shadow-sm">
            {notifications.length > 9 ? '9+' : notifications.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 rounded-2xl glass-panel border-slate-700/60 shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-400" />
              <h4 className="text-sm font-semibold text-slate-100">Live Notifications</h4>
            </div>
            <span className="text-xs font-mono text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded-full border border-blue-800/50">
              {notifications.length} updates
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/50">
            {isLoading && notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 font-mono">Syncing updates...</div>
            ) : notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                <Bell className="w-6 h-6 mx-auto mb-2 text-slate-600 opacity-50" />
                No new notifications
              </div>
            ) : (
              notifications.map((item) => (
                <div key={item.id} className="p-3.5 hover:bg-slate-900/60 transition flex items-start gap-3">
                  <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                    {getIcon(item.message)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-200 leading-relaxed">{item.message}</p>
                    <span className="text-[10px] font-mono text-slate-500 mt-1 block">
                      {formatRelative(item.created_at)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
