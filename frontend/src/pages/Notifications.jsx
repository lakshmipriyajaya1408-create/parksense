import React, { useState, useEffect } from 'react';
import { Bell, RefreshCw, Clock, ArrowRightLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { notificationApi } from '../api/notificationApi';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { formatRelative, formatDateTime } from '../utils/date';
import { parseApiError } from '../utils/errors';

export function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchNotes = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await notificationApi.getMyNotifications();
      setNotifications(data);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const getIcon = (message) => {
    const text = message.toLowerCase();
    if (text.includes('reassigned') || text.includes('moved')) {
      return <ArrowRightLeft className="w-5 h-5 text-amber-400" />;
    }
    if (text.includes('overstay') || text.includes('ended')) {
      return <AlertTriangle className="w-5 h-5 text-rose-400" />;
    }
    if (text.includes('confirmed') || text.includes('success')) {
      return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
    }
    return <Clock className="w-5 h-5 text-blue-400" />;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="glass-panel rounded-3xl p-6 border border-slate-800 flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
            <Bell className="w-4 h-4" /> Live Alerts Dispatch
          </span>
          <h1 className="text-2xl font-bold text-white mt-1">Notifications & System Events</h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Chronological audit of booking updates, camera triggers, and auto-reassignments.
          </p>
        </div>

        <button
          onClick={fetchNotes}
          className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {isLoading ? (
        <LoadingState message="Fetching system notifications..." />
      ) : error ? (
        <ErrorState error={error} onRetry={fetchNotes} />
      ) : notifications.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center border border-slate-800 text-slate-400 font-mono text-xs">
          <Bell className="w-8 h-8 mx-auto mb-2 text-slate-600" />
          No notifications recorded yet.
        </div>
      ) : (
        <div className="glass-panel rounded-2xl p-4 border border-slate-800 divide-y divide-slate-800/60 font-mono text-xs">
          {notifications.map((item) => (
            <div key={item.id} className="py-4 flex items-start gap-4 hover:bg-slate-900/40 px-2 rounded-xl transition">
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                {getIcon(item.message)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-slate-200 text-xs leading-relaxed font-sans">{item.message}</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-500 mt-1">
                  <span>{formatRelative(item.created_at)}</span>
                  <span>•</span>
                  <span>{formatDateTime(item.created_at)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
