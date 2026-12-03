import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export function ErrorState({ error, onRetry, title = 'Unable to Load Data' }) {
  const errorMessage = typeof error === 'string' ? error : error?.message || 'An error occurred';

  return (
    <div className="glass-panel rounded-xl p-6 border-rose-500/30 text-center max-w-lg mx-auto my-6">
      <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto mb-3">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="text-slate-100 font-semibold text-base mb-1">{title}</h3>
      <p className="text-rose-300/90 text-sm leading-relaxed mb-4 font-mono bg-rose-950/30 p-2.5 rounded-lg border border-rose-500/20 text-left overflow-x-auto">
        {errorMessage}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry Request
        </button>
      )}
    </div>
  );
}
