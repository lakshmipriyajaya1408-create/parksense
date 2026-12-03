import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { 
  Compass, 
  MapPin, 
  Calendar, 
  User, 
  HelpCircle, 
  Search, 
  ShieldCheck, 
  ChevronDown, 
  Car, 
  X, 
  Menu,
  Phone,
  MessageCircle,
  ExternalLink,
  LogOut
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ParkAIVoiceAssistant } from './ParkAIVoiceAssistant';

export function ParkAILayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const handleLogout = () => {
    logout();
    setShowProfileDropdown(false);
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f0f4fc] text-slate-800 font-sans flex flex-col selection:bg-blue-100 selection:text-blue-900">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-blue-100/70 shadow-[0_2px_15px_rgba(0,0,0,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-lg shadow-md shadow-blue-500/25 group-hover:scale-105 transition duration-200">
                  P
                </div>
                <div>
                  <span className="text-xl font-black tracking-tight text-slate-900 flex items-center">
                    Park<span className="text-blue-600">AI</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold tracking-tight block -mt-1">
                    Smart Parking. Smarter You.
                  </span>
                </div>
              </Link>

              {/* Desktop Nav Links */}
              <nav className="hidden md:flex items-center gap-1.5">
                <Link
                  to="/"
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive('/') && location.pathname === '/'
                      ? 'bg-blue-100/70 text-blue-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Home
                </Link>
                <Link
                  to="/find-parking"
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive('/find-parking')
                      ? 'bg-blue-100/70 text-blue-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Find Parking
                </Link>
                <Link
                  to="/my-bookings"
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive('/my-bookings')
                      ? 'bg-blue-100/70 text-blue-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  My Bookings
                </Link>
                <a
                  href="#how-it-works"
                  onClick={(e) => {
                    if (location.pathname !== '/') {
                      e.preventDefault();
                      navigate('/#how-it-works');
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
                >
                  How it Works
                </a>
                <Link
                  to="/insights"
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive('/insights')
                      ? 'bg-blue-100/70 text-blue-700 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  Insights
                </Link>
              </nav>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-3">
              {/* Help Button */}
              <button
                onClick={() => setShowHelpModal(true)}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium transition"
              >
                <HelpCircle className="w-4 h-4 text-slate-400" />
                <span>Help</span>
              </button>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold shadow-sm transition duration-150"
                  title="Go to Admin Workspace & YOLO Detection Studio"
                >
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>Admin Center (YOLO)</span>
                </Link>
              )}

              {/* Profile Avatar & Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-1.5 p-1 rounded-full border border-slate-200 hover:border-slate-300 bg-white shadow-sm transition"
                >
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                    {user?.name ? user.name[0].toUpperCase() : 'L'}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 mr-1" />
                </button>

                {/* Dropdown */}
                {showProfileDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-sm font-bold text-slate-900">{user?.name || 'Lakshmi Narayanan'}</p>
                      <p className="text-xs text-slate-400 truncate">{user?.email || 'lakshmi@gmail.com'}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setShowProfileDropdown(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition"
                    >
                      <User className="w-4 h-4" />
                      <span>My Profile & Vehicles</span>
                    </Link>
                    <Link
                      to="/my-bookings"
                      onClick={() => setShowProfileDropdown(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Reservations & Passes</span>
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setShowProfileDropdown(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-blue-700 bg-blue-50/70 hover:bg-blue-100 transition font-bold border-t border-slate-100"
                      >
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        <span>Admin Center (YOLO Detection)</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-rose-600 transition border-t border-slate-100"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out / switch account</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-20 md:pb-8">
        <Outlet />
      </main>
      <ParkAIVoiceAssistant />

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/80 px-6 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex items-center justify-around">
          <Link
            to="/"
            className={`flex flex-col items-center gap-1 ${
              location.pathname === '/' ? 'text-blue-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span className="text-[11px]">Home</span>
          </Link>
          <Link
            to="/find-parking"
            className={`flex flex-col items-center gap-1 ${
              isActive('/find-parking') ? 'text-blue-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Search className="w-5 h-5" />
            <span className="text-[11px]">Search</span>
          </Link>
          <Link
            to="/my-bookings"
            className={`flex flex-col items-center gap-1 ${
              isActive('/my-bookings') ? 'text-blue-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span className="text-[11px]">Bookings</span>
          </Link>
          <Link
            to="/profile"
            className={`flex flex-col items-center gap-1 ${
              isActive('/profile') ? 'text-blue-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[11px]">Profile</span>
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="flex flex-col items-center gap-1 text-slate-800 hover:text-blue-600"
              title="Admin Workspace & YOLO"
            >
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              <span className="text-[11px] font-bold text-indigo-700">Admin</span>
            </Link>
          )}
        </div>
      </div>

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  ?
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">How can we help?</h3>
                  <p className="text-xs text-slate-400">ParkAI 24/7 Smart Assistance</p>
                </div>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-600">
              <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100">
                <p className="font-semibold text-blue-900">What happens if my destination parking is full?</p>
                <p className="text-xs text-blue-800/80 mt-1">
                  Our AI automatically analyzes nearby lots and finds the best spot with short walking distance and high availability confidence.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <p className="font-semibold text-slate-900">How do I enter the parking space?</p>
                <p className="text-xs text-slate-500 mt-1">
                  Simply scan the digital QR pass generated upon booking at the entry gate barrier.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <a
                  href="tel:+919840123456"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs text-center flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Phone className="w-3.5 h-3.5" /> Call Support
                </a>
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs text-center"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
