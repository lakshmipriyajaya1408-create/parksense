import React from 'react';
import { Loader2, Cpu } from 'lucide-react';

export function LoadingState({ message = 'Loading AI data...', subtext = 'Fetching real-time state from ParkSense backend' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="relative mb-4">
        <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
          <Cpu className="w-6 h-6 " />
        </div>
        <Loader2 className="w-14 h-14 text-blue-400 animate-spin absolute -top-1 -left-1 opacity-70" />
      </div>
      <p className="text-slate-200 font-medium text-sm tracking-wide">{message}</p>
      {subtext && <p className="text-slate-500 text-xs mt-1">{subtext}</p>}
    </div>
  );
}
