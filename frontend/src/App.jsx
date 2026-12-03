import React from 'react';
import { Routes, Route, Navigate, useLocation, Outlet, Link } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Sidebar } from './components/Sidebar';
import { LoadingState } from './components/LoadingState';
import { Login } from './pages/Login';
import { Register } from './pages/Register';

// Customer ParkAI Experience
import { ParkAIProvider } from './pages/customer/ParkAIContext';
import { ParkAILayout } from './pages/customer/ParkAILayout';
import { ParkAIHome } from './pages/customer/ParkAIHome';
import { ParkAIDiscovery } from './pages/customer/ParkAIDiscovery';
import { ParkAIDetails } from './pages/customer/ParkAIDetails';
import { ParkAISlotSelect } from './pages/customer/ParkAISlotSelect';
import { ParkAIBooking } from './pages/customer/ParkAIBooking';
import { ParkAIConfirmation } from './pages/customer/ParkAIConfirmation';
import { ParkAINavigation } from './pages/customer/ParkAINavigation';
import { ParkAIBookings } from './pages/customer/ParkAIBookings';
import { ParkAIProfile } from './pages/customer/ParkAIProfile';
import { ParkAIInsights } from './pages/customer/ParkAIInsights';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { LiveParking } from './pages/admin/LiveParking';
import { Detection } from './pages/admin/Detection';
import { CreateParkingLot } from './pages/admin/CreateParkingLot';
import { Prediction } from './pages/admin/Prediction';
import { Pricing } from './pages/admin/Pricing';
import { Analytics } from './pages/admin/Analytics';
import { ModelTraining } from './pages/admin/ModelTraining';
import { AdminBookings } from './pages/admin/AdminBookings';
import { ShieldAlert } from 'lucide-react';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f0f4fc]">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ? children : <Outlet />;
}

function AdminLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#f0f4fc] text-slate-800 font-sans flex flex-col selection:bg-blue-100 selection:text-blue-900">
      {/* Top Navbar matching Customer UI */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-blue-100/70 shadow-[0_2px_15px_rgba(0,0,0,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo + Brand */}
            <div className="flex items-center gap-8">
              <Link to="/admin" className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-lg shadow-sm group-hover:scale-105 transition duration-200">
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

            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-3">
              <div className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold tracking-wide">
                Admin Center
              </div>

              {/* User Avatar */}
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                {user?.name?.[0]?.toUpperCase() || 'A'}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container with Sidebar + Content */}
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6 md:p-8 min-w-0 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ParkAIProvider>
      <Routes>
        {/* Customer Experience (Light Theme, Modern Mobility Design) */}
        <Route element={<ParkAILayout />}>
          <Route path="/" element={<ParkAIHome />} />
          <Route path="/find-parking" element={<ParkAIDiscovery />} />
          <Route path="/discover" element={<ParkAIDiscovery />} />
          <Route path="/trip-planner" element={<ParkAIDiscovery />} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/parking-details/:id" element={<ParkAIDetails />} />
          <Route path="/select-slot" element={<ParkAISlotSelect />} />
          <Route path="/select-slot/:id" element={<ParkAISlotSelect />} />
          <Route path="/book" element={<ParkAIBooking />} />
          <Route path="/booking" element={<ParkAIBooking />} />
          <Route path="/confirmation" element={<ParkAIConfirmation />} />
          <Route path="/navigation" element={<ParkAINavigation />} />
          <Route path="/my-bookings" element={<ParkAIBookings />} />
          <Route path="/profile" element={<ParkAIProfile />} />
          <Route path="/insights" element={<ParkAIInsights />} />
        </Route>

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Admin Workspace Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="live" element={<LiveParking />} />
            <Route path="detection" element={<Detection />} />
            <Route path="create-lot" element={<CreateParkingLot />} />
            <Route path="prediction" element={<Prediction />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="training" element={<ModelTraining />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="bookings" element={<AdminBookings />} />
          </Route>
        </Route>

        {/* Fallback to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ParkAIProvider>
  );
}
