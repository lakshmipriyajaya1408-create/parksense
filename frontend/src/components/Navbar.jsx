import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Car, 
  Sparkles, 
  ShieldCheck, 
  LogOut, 
  Menu, 
  X, 
  TrendingUp, 
  CalendarCheck,
  Radio,
  User as UserIcon
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { NotificationBell } from './NotificationBell';

export function Navbar({ wsStatus = 'connected' }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-600 p-0.5 shadow-sm group-hover:shadow-sm transition duration-300">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <Car className="w-5 h-5 text-blue-400 group-hover:scale-110 transition duration-300" />
                </div>
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                  ParkSense <span className="text-blue-400 font-mono text-sm tracking-wider bg-blue-950/60 px-1.5 py-0.2 rounded border border-blue-800/60">AI</span>
                </span>
                <span className="text-[10px] text-slate-400 block -mt-1 font-mono tracking-widest uppercase">
                  Computer Vision & Live Slots
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            {isAuthenticated && (
              <div className="hidden md:flex items-center gap-1 ml-4">
                <Link
                  to="/dashboard"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium tracking-wide transition ${
                    isActive('/dashboard')
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  Dashboard
                </Link>
                {!isAdmin && (
                  <Link
                    to="/trip-planner"
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium tracking-wide transition flex items-center gap-1.5 ${
                      isActive('/trip-planner')
                        ? 'bg-gradient-to-r from-blue-500/20 to-blue-500/20 text-blue-300 border border-blue-400/50 shadow-sm'
                        : 'text-blue-400 hover:text-blue-300 hover:bg-blue-950/40 border border-blue-500/30'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-400 " />
                    <span>AI Trip & Route</span>
                  </Link>
                )}
                <Link
                  to="/parking"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium tracking-wide transition ${
                    isActive('/parking')
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  Live Map & Reserve
                </Link>
                <Link
                  to="/my-bookings"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium tracking-wide transition ${
                    isActive('/my-bookings')
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  My Bookings
                </Link>
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="hidden md:flex items-center gap-3">
            {/* Live WebSocket status pill */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-mono">
              <span className={`w-2 h-2 rounded-full ${
                wsStatus === 'connected' 
                  ? 'bg-emerald-400 shadow-sm ' 
                  : 'bg-amber-400 shadow-sm'
              }`} />
              <span className={wsStatus === 'connected' ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                {wsStatus === 'connected' ? '● LIVE' : '○ RECONNECTING'}
              </span>
            </div>

            {isAuthenticated ? (
              <>
                <NotificationBell />

                {/* Role Pill & Admin Switch */}
                {isAdmin ? (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600/20 to-blue-600/20 hover:from-blue-600/30 hover:to-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-medium transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    <span>Admin Workspace</span>
                  </Link>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-slate-900 text-slate-400 border border-slate-800 text-[11px] font-mono uppercase">
                    Driver
                  </span>
                )}

                {/* User menu & Logout */}
                <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-200">{user?.name}</p>
                    <p className="text-[10px] font-mono text-slate-500 truncate max-w-[120px]">{user?.email}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-900 border border-transparent hover:border-slate-800 transition"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-900 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-400 text-slate-950 text-xs font-semibold shadow-sm transition"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="flex md:hidden items-center gap-2">
            {isAuthenticated && <NotificationBell />}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-slate-900 text-slate-300 hover:text-white border border-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-b border-slate-800 px-4 pt-2 pb-4 space-y-2 bg-slate-950/95">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs font-mono">
            <span className="text-slate-400">WebSocket Stream:</span>
            <span className={wsStatus === 'connected' ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
              {wsStatus === 'connected' ? '● LIVE' : '○ RECONNECTING'}
            </span>
          </div>

          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-900"
              >
                Dashboard
              </Link>
              {!isAdmin && (
                <Link
                  to="/trip-planner"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-semibold text-blue-300 bg-blue-950/30 border border-blue-800/50"
                >
                  ✨ AI Trip & Route Navigator
                </Link>
              )}
              <Link
                to="/parking"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-900"
              >
                Live Map & Reserve
              </Link>
              <Link
                to="/my-bookings"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-900"
              >
                My Bookings
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-semibold text-blue-400 bg-blue-950/40 border border-blue-800/40"
                >
                  Admin Workspace →
                </Link>
              )}

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-200">{user?.name}</p>
                  <p className="text-[10px] font-mono text-slate-500">{user?.email}</p>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-400 text-xs font-medium border border-rose-500/30"
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2 pt-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full py-2 text-center rounded-lg bg-slate-900 text-slate-200 text-sm font-medium"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full py-2 text-center rounded-lg bg-blue-500 text-slate-950 text-sm font-bold"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
