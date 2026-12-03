import React from 'react';
import { Car, Lock, CheckCircle, HelpCircle } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function ParkingSlot({ slot, isSelected, onClick, predictedFreeProb = null }) {
  const status = (slot.status || 'unknown').toLowerCase();

  const getBorderColor = () => {
    if (isSelected) return 'border-blue-600 ring-2 ring-blue-500/30 shadow-md bg-blue-50/50';
    switch (status) {
      case 'free':
      case 'vacant':
        return 'border-emerald-200 hover:border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 shadow-xs';
      case 'occupied':
        return 'border-rose-200 bg-rose-50/70 shadow-xs';
      case 'reserved':
        return 'border-amber-200 bg-amber-50/70 shadow-xs';
      default:
        return 'border-slate-200 bg-slate-50 shadow-xs';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'free':
      case 'vacant':
        return <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />;
      case 'occupied':
        return <Car className="w-3.5 h-3.5 text-rose-600" />;
      case 'reserved':
        return <Lock className="w-3.5 h-3.5 text-amber-600" />;
      default:
        return <HelpCircle className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  return (
    <div
      onClick={() => onClick(slot)}
      className={`relative cursor-pointer transition-all duration-200 rounded-xl p-3 border ${getBorderColor()} flex flex-col justify-between min-h-[92px] group`}
    >
      {/* Top row: Slot number and status icon */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-slate-900 group-hover:text-blue-600 transition">
          {slot.slot_number}
        </span>
        <div className="p-1 rounded-md bg-white border border-slate-200/80 shadow-xs">
          {getStatusIcon()}
        </div>
      </div>

      {/* Middle/Bottom: Status Badge & optional AI probability */}
      <div className="mt-2 space-y-1">
        <div className="flex items-center justify-between">
          <StatusBadge status={status} size="xs" />
        </div>

        {predictedFreeProb !== null && (
          <div className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 flex items-center justify-between">
            <span>Free Prob:</span>
            <span>{(predictedFreeProb * 100).toFixed(0)}%</span>
          </div>
        )}
      </div>

      {/* Coordinates tooltip on hover */}
      {slot.box && (
        <span className="text-[9px] font-mono text-slate-400 truncate mt-1 block">
          [{slot.box.map((v) => Math.round(v)).join(', ')}]
        </span>
      )}
    </div>
  );
}
