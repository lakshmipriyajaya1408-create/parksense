import React from 'react';

export function StatusBadge({ status, size = 'sm' }) {
  const normalized = (status || '').toLowerCase();

  const styles = {
    // Slot statuses
    free: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold',
    vacant: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold',
    available: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold',
    occupied: 'bg-rose-50 text-rose-700 border-rose-200 font-bold',
    reserved: 'bg-amber-50 text-amber-700 border-amber-200 font-bold',
    unknown: 'bg-slate-100 text-slate-500 border-slate-200 font-medium',

    // Booking statuses
    active: 'bg-blue-50 text-blue-700 border-blue-200 font-bold',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold',
    cancelled: 'bg-slate-100 text-slate-500 border-slate-200 font-medium',
    overstay: 'bg-rose-50 text-rose-700 border-rose-200 font-extrabold ',
  };

  const labels = {
    free: 'AVAILABLE',
    vacant: 'VACANT',
    available: 'AVAILABLE',
    occupied: 'OCCUPIED',
    reserved: 'RESERVED',
    unknown: 'UNKNOWN',
    active: 'ACTIVE',
    completed: 'COMPLETED',
    cancelled: 'CANCELLED',
    overstay: 'OVERSTAY',
  };

  const styleClass = styles[normalized] || 'bg-slate-800 text-slate-300 border-slate-700';
  const label = labels[normalized] || status?.toUpperCase() || 'UNKNOWN';

  const sizeClass = size === 'xs' 
    ? 'text-[10px] px-1.5 py-0.5 tracking-wider font-mono'
    : size === 'lg'
    ? 'text-sm px-3 py-1 font-mono tracking-wider'
    : 'text-xs px-2.5 py-0.5 font-mono tracking-wider';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${styleClass} ${sizeClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${
        normalized === 'free' || normalized === 'vacant' || normalized === 'available'
          ? 'bg-emerald-400 shadow-sm'
          : normalized === 'occupied' || normalized === 'overstay'
          ? 'bg-rose-400 shadow-sm'
          : normalized === 'reserved'
          ? 'bg-amber-400 shadow-sm'
          : normalized === 'active'
          ? 'bg-blue-400 shadow-sm'
          : 'bg-slate-400'
      }`} />
      {label}
    </span>
  );
}
