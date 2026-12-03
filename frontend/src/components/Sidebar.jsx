import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Scan,
  PlusSquare,
  TrendingUp,
  DollarSign,
  Cpu,
  BarChart3,
  CalendarCheck,
  ChevronLeft,
  Sparkles
} from 'lucide-react';

const adminLinks = [
  { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
  { name: 'Live Monitoring', path: '/admin/live', icon: Radio },
  { name: 'Slot Status', path: '/admin/detection', icon: Scan },
  { name: 'Create Lot (AI)', path: '/admin/create-lot', icon: PlusSquare },
  { name: 'Availability Forecast', path: '/admin/prediction', icon: TrendingUp },
  { name: 'Dynamic Pricing', path: '/admin/pricing', icon: DollarSign },
  { name: 'Model Training', path: '/admin/training', icon: Cpu },
  { name: 'Analytics & Reports', path: '/admin/analytics', icon: BarChart3 },
  { name: 'Booking Alerts', path: '/admin/bookings', icon: CalendarCheck },
];

export function Sidebar() {
  return (
    <aside className="w-64 shrink-0 bg-white/95 backdrop-blur-md border-r border-blue-100/80 shadow-[2px_0_20px_rgba(37,99,235,0.03)] flex flex-col h-[calc(100vh-4rem)] sticky top-16 z-30">
      {/* Admin header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Admin Center</h3>
            <span className="text-[10px] text-blue-700 font-semibold block -mt-0.5">ParkSense AI</span>
          </div>
        </div>
        <Link
          to="/"
          className="text-blue-700 hover:text-blue-800 px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[11px] font-semibold flex items-center gap-1 transition"
          title="Back to Customer App"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>App</span>
        </Link>
      </div>

      {/* Nav list */}
      <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
        {adminLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition ${
                  isActive
                    ? 'bg-blue-600 text-white font-bold border border-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* AI status badge */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/70">
        <div className="p-2.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            <span className="text-[11px] font-semibold text-slate-700">Computer vision</span>
          </div>
          <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
            READY
          </span>
        </div>
      </div>
    </aside>
  );
}
