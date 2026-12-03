import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Car, 
  MapPin, 
  CreditCard, 
  Bell, 
  Plus, 
  Edit2, 
  Sparkles,
  X,
  Trash2
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useParkAI } from './ParkAIContext';

const DEFAULT_VEHICLES = [
  { id: 'vehicle-1', make: 'Hyundai Creta', plate: 'TN 09 BX 4821', type: 'Sedan / SUV', isDefault: true },
  { id: 'vehicle-2', make: 'Honda Activa 6G', plate: 'TN 07 CA 9012', type: 'Two Wheeler', isDefault: false },
];

const DEFAULT_SAVED_PLACES = [
  { id: 'place-1', label: 'Home', address: '4th Cross Street, Adyar, Chennai' },
  { id: 'place-2', label: 'Office', address: 'Olympia Tech Park, Guindy, Chennai' },
  { id: 'place-3', label: 'Temple', address: 'Kapaleeshwarar Temple, Mylapore' },
];

const DEFAULT_PAYMENT_METHODS = [
  { id: 'payment-1', label: 'UPI (GPay / PhonePe)', type: 'UPI', detail: 'lakshmi@okaxis', isPrimary: true },
  { id: 'payment-2', label: 'HDFC Visa Credit Card', type: 'Card', detail: '•••• 4242', expiry: '09/28', isPrimary: false },
];

const DEFAULT_PREFERENCES = {
  autoRouting: true,
  messagePasses: true,
};

function readStoredValue(key, fallback) {
  const savedValue = localStorage.getItem(key);
  if (!savedValue) return fallback;

  try {
    const parsedValue = JSON.parse(savedValue);
    if (Array.isArray(fallback)) return Array.isArray(parsedValue) ? parsedValue : fallback;
    if (fallback && typeof fallback === 'object') {
      return parsedValue && typeof parsedValue === 'object' && !Array.isArray(parsedValue)
        ? parsedValue
        : fallback;
    }
    return parsedValue;
  } catch (error) {
    console.error(`Unable to load saved profile setting "${key}".`, error);
    return fallback;
  }
}

export function ParkAIProfile() {
  const navigate = useNavigate();
  const { setDestination } = useParkAI();
  const { user, updateProfile } = useAuth();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: localStorage.getItem('parksense_phone') || '+91 98401 23456',
  });
  const [profileError, setProfileError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [vehicles, setVehicles] = useState(() => readStoredValue('parksense_profile_vehicles', DEFAULT_VEHICLES));
  const [savedPlaces, setSavedPlaces] = useState(() => readStoredValue('parksense_profile_places', DEFAULT_SAVED_PLACES));
  const [paymentMethods, setPaymentMethods] = useState(() => readStoredValue('parksense_profile_payments', DEFAULT_PAYMENT_METHODS));
  const [preferences, setPreferences] = useState(() => ({
    ...DEFAULT_PREFERENCES,
    ...readStoredValue('parksense_profile_preferences', {}),
  }));
  const [editorType, setEditorType] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editorForm, setEditorForm] = useState({});

  useEffect(() => {
    localStorage.setItem('parksense_profile_vehicles', JSON.stringify(vehicles));
  }, [vehicles]);

  useEffect(() => {
    localStorage.setItem('parksense_profile_places', JSON.stringify(savedPlaces));
  }, [savedPlaces]);

  useEffect(() => {
    localStorage.setItem('parksense_profile_payments', JSON.stringify(paymentMethods));
  }, [paymentMethods]);

  useEffect(() => {
    localStorage.setItem('parksense_profile_preferences', JSON.stringify(preferences));
  }, [preferences]);

  const openSettingsEditor = (type, item = null) => {
    setEditorType(type);
    setEditingId(item?.id ?? null);
    if (type === 'vehicle') {
      setEditorForm({ make: item?.make || '', plate: item?.plate || '', vehicleType: item?.type || 'Car' });
    } else if (type === 'place') {
      setEditorForm({ label: item?.label || '', address: item?.address || '' });
    } else {
      setEditorForm({
        label: item?.label || '',
        type: item?.type || 'UPI',
        detail: item?.detail || '',
        expiry: item?.expiry || '',
      });
    }
  };

  const saveSettingsEditor = (event) => {
    event.preventDefault();
    const id = editingId ?? `${editorType}-${Date.now()}`;

    if (editorType === 'vehicle') {
      const current = vehicles.find((vehicle) => vehicle.id === editingId);
      const vehicle = {
        id,
        make: editorForm.make.trim(),
        plate: editorForm.plate.trim().toUpperCase(),
        type: editorForm.vehicleType,
        isDefault: current?.isDefault || (!current && vehicles.length === 0),
      };
      setVehicles((items) => current
        ? items.map((item) => item.id === id ? vehicle : item)
        : [...items, vehicle]);
    } else if (editorType === 'place') {
      const place = {
        id,
        label: editorForm.label.trim(),
        address: editorForm.address.trim(),
      };
      setSavedPlaces((items) => editingId
        ? items.map((item) => item.id === id ? place : item)
        : [...items, place]);
    } else if (editorType === 'payment') {
      const current = paymentMethods.find((method) => method.id === editingId);
      const paymentMethod = {
        id,
        label: editorForm.label.trim(),
        type: editorForm.type,
        detail: editorForm.detail.trim(),
        expiry: editorForm.type === 'Card' ? editorForm.expiry.trim() : '',
        isPrimary: current?.isPrimary || (!current && paymentMethods.length === 0),
      };
      setPaymentMethods((items) => current
        ? items.map((item) => item.id === id ? paymentMethod : item)
        : [...items, paymentMethod]);
    }

    setEditorType(null);
  };

  const setDefaultVehicle = (vehicleId) => {
    setVehicles((items) => items.map((item) => ({ ...item, isDefault: item.id === vehicleId })));
  };

  const setPrimaryPaymentMethod = (paymentId) => {
    setPaymentMethods((items) => items.map((item) => ({ ...item, isPrimary: item.id === paymentId })));
  };

  const removeVehicle = (vehicleId) => {
    setVehicles((items) => {
      const remaining = items.filter((item) => item.id !== vehicleId);
      if (remaining.length && !remaining.some((item) => item.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      return remaining;
    });
  };

  const removeSavedPlace = (placeId) => {
    setSavedPlaces((items) => items.filter((item) => item.id !== placeId));
  };

  const removePaymentMethod = (paymentId) => {
    setPaymentMethods((items) => {
      const remaining = items.filter((item) => item.id !== paymentId);
      if (remaining.length && !remaining.some((item) => item.isPrimary)) {
        remaining[0] = { ...remaining[0], isPrimary: true };
      }
      return remaining;
    });
  };

  const handleQuickRoute = (place) => {
    setDestination(place.address);
    navigate('/find-parking');
  };

  const openProfileEditor = () => {
    setProfileForm({
      name: user?.name || '',
      email: user?.email || '',
      phone: localStorage.getItem('parksense_phone') || '+91 98401 23456',
    });
    setProfileError('');
    setIsEditOpen(true);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileError('');
    setIsSaving(true);

    const result = await updateProfile({
      name: profileForm.name,
      email: profileForm.email,
    });

    if (result.success) {
      localStorage.setItem('parksense_phone', profileForm.phone);
      setIsEditOpen(false);
    } else {
      setProfileError(result.error || 'Unable to update profile.');
    }
    setIsSaving(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Profile Summary Card */}
      <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 shadow-[0_4px_25px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 p-1 shadow-lg shadow-blue-500/20">
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-blue-600 text-3xl font-extrabold">
              {user?.name ? user.name[0].toUpperCase() : 'L'}
            </div>
          </div>
          <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white shadow-sm" />
        </div>

        <div className="text-center sm:text-left space-y-1 flex-1">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900">
              {user?.name || 'Lakshmi Narayanan'}
            </h1>
            <span className="text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full border border-blue-200">
              Verified Driver
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            {user?.email || 'lakshmi@gmail.com'} • {localStorage.getItem('parksense_phone') || '+91 98401 23456'}
          </p>

          <div className="flex items-center justify-center sm:justify-start gap-3 pt-2 text-xs text-slate-600">
            <span className="flex items-center gap-1 font-semibold text-blue-600">
              <Sparkles className="w-3.5 h-3.5" /> 8 Parkings Completed
            </span>
            <span>•</span>
            <span className="text-emerald-600 font-semibold">
              ₹340 Saved with AI
            </span>
          </div>
        </div>

        <button
          onClick={openProfileEditor}
          className="px-5 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200 transition"
        >
          Edit Profile
        </button>
      </div>

      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Edit Profile</h2>
                <p className="text-xs text-slate-500 mt-0.5">Update your personal details</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
                aria-label="Close profile editor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={saveProfile} className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold text-slate-700">Full name</span>
                <input
                  value={profileForm.name}
                  onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })}
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-slate-700">Email address</span>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })}
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-slate-700">Phone number</span>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })}
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </label>

              {profileError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                  {profileError}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grid: Vehicles & Saved Places */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Vehicles */}
        <div className="bg-white rounded-3xl p-6 shadow-[0_4px_25px_rgba(0,0,0,0.03)] border border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Car className="w-4 h-4 text-blue-600" />
              <span>Registered Vehicles</span>
            </h3>
            <button
              type="button"
              onClick={() => openSettingsEditor('vehicle')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="space-y-3">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{v.make}</p>
                    {v.isDefault && (
                      <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.2 rounded-full font-bold">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono font-bold text-slate-600 mt-0.5">{v.plate}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{v.type}</p>
                </div>

                <div className="flex items-center gap-1">
                  {!v.isDefault && (
                    <button
                      type="button"
                      onClick={() => setDefaultVehicle(v.id)}
                      className="text-[10px] font-bold text-blue-600 hover:text-blue-700 px-1.5"
                    >
                      Set default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openSettingsEditor('vehicle', v)}
                    className="text-xs text-slate-400 hover:text-slate-600 p-1"
                    aria-label={`Edit ${v.make}`}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeVehicle(v.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 p-1"
                    aria-label={`Remove ${v.make}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Saved Locations */}
        <div className="bg-white rounded-3xl p-6 shadow-[0_4px_25px_rgba(0,0,0,0.03)] border border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>Saved Locations</span>
            </h3>
            <button
              type="button"
              onClick={() => openSettingsEditor('place')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="space-y-3">
            {savedPlaces.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{p.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{p.address}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleQuickRoute(p)}
                    className="text-xs font-bold text-blue-600 bg-white px-2.5 py-1 rounded-xl shadow-sm border border-slate-200 hover:bg-blue-50"
                  >
                    Quick Route
                  </button>
                  <button
                    type="button"
                    onClick={() => openSettingsEditor('place', p)}
                    className="text-xs text-slate-400 hover:text-slate-600 p-1"
                    aria-label={`Edit ${p.label}`}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedPlace(p.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 p-1"
                    aria-label={`Remove ${p.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payment Methods & Notifications Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment Methods */}
        <div className="bg-white rounded-3xl p-6 shadow-[0_4px_25px_rgba(0,0,0,0.03)] border border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span>Payment Methods</span>
            </h3>
            <button
              type="button"
              onClick={() => openSettingsEditor('payment')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Card / UPI
            </button>
          </div>

          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <div key={method.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{method.label}</p>
                  <p className="text-xs font-mono text-slate-500">{method.detail}</p>
                  {method.type === 'Card' && method.expiry && (
                    <p className="text-[10px] text-slate-400 mt-0.5">Exp {method.expiry}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {method.isPrimary ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Primary
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPrimaryPaymentMethod(method.id)}
                      className="text-[10px] font-bold text-blue-600 hover:text-blue-700 px-1.5"
                    >
                      Set primary
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openSettingsEditor('payment', method)}
                    className="text-xs text-slate-400 hover:text-slate-600 p-1"
                    aria-label={`Edit ${method.label}`}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removePaymentMethod(method.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 p-1"
                    aria-label={`Remove ${method.label}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notifications & AI Preferences */}
        <div className="bg-white rounded-3xl p-6 shadow-[0_4px_25px_rgba(0,0,0,0.03)] border border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600" />
              <span>Smart Preferences</span>
            </h3>
          </div>

          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900 text-xs">AI Alternative Auto-Routing</p>
                <p className="text-[11px] text-slate-400">Automatically suggest nearby bays if destination is full</p>
              </div>
              <input
                type="checkbox"
                checked={preferences.autoRouting}
                onChange={(event) => setPreferences((current) => ({ ...current, autoRouting: event.target.checked }))}
                className="w-4 h-4 rounded text-blue-600"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer">
              <div>
                <p className="font-bold text-slate-900 text-xs">WhatsApp & SMS Passes</p>
                <p className="text-[11px] text-slate-400">Receive QR parking pass directly on WhatsApp</p>
              </div>
              <input
                type="checkbox"
                checked={preferences.messagePasses}
                onChange={(event) => setPreferences((current) => ({ ...current, messagePasses: event.target.checked }))}
                className="w-4 h-4 rounded text-blue-600"
              />
            </label>
          </div>
        </div>
      </div>

      {editorType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          role="presentation"
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 shadow-2xl border border-slate-100"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-editor-title"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 id="settings-editor-title" className="text-lg font-extrabold text-slate-900">
                  {editingId ? 'Edit' : 'Add'} {editorType === 'vehicle' ? 'Vehicle' : editorType === 'place' ? 'Saved Location' : 'Payment Method'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Changes are saved on this device.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditorType(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
                aria-label="Close editor"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={saveSettingsEditor} className="space-y-4">
              {editorType === 'vehicle' && (
                <>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Vehicle name</span>
                    <input
                      value={editorForm.make}
                      onChange={(event) => setEditorForm((current) => ({ ...current, make: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      placeholder="e.g. Hyundai Creta"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Registration number</span>
                    <input
                      value={editorForm.plate}
                      onChange={(event) => setEditorForm((current) => ({ ...current, plate: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      placeholder="e.g. TN 09 BX 4821"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Vehicle type</span>
                    <select
                      value={editorForm.vehicleType}
                      onChange={(event) => setEditorForm((current) => ({ ...current, vehicleType: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    >
                      <option>Car</option>
                      <option>Sedan / SUV</option>
                      <option>SUV</option>
                      <option>Two Wheeler</option>
                    </select>
                  </label>
                </>
              )}

              {editorType === 'place' && (
                <>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Location name</span>
                    <input
                      value={editorForm.label}
                      onChange={(event) => setEditorForm((current) => ({ ...current, label: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      placeholder="e.g. Home"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Address or destination</span>
                    <input
                      value={editorForm.address}
                      onChange={(event) => setEditorForm((current) => ({ ...current, address: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      placeholder="Street, area, Chennai"
                      required
                    />
                  </label>
                </>
              )}

              {editorType === 'payment' && (
                <>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Method name</span>
                    <input
                      value={editorForm.label}
                      onChange={(event) => setEditorForm((current) => ({ ...current, label: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      placeholder="e.g. HDFC Visa Card"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">Payment type</span>
                    <select
                      value={editorForm.type}
                      onChange={(event) => setEditorForm((current) => ({ ...current, type: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-700">
                      {editorForm.type === 'UPI' ? 'UPI ID' : 'Card last four digits'}
                    </span>
                    <input
                      value={editorForm.detail}
                      onChange={(event) => setEditorForm((current) => ({ ...current, detail: event.target.value }))}
                      className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      placeholder={editorForm.type === 'UPI' ? 'name@bank' : '4242'}
                      required
                    />
                    <span className="mt-1 block text-[11px] text-slate-400">
                      Do not enter a full card number or CVV.
                    </span>
                  </label>
                  {editorForm.type === 'Card' && (
                    <label className="block">
                      <span className="text-xs font-bold text-slate-700">Expiry (MM/YY)</span>
                      <input
                        value={editorForm.expiry}
                        onChange={(event) => setEditorForm((current) => ({ ...current, expiry: event.target.value }))}
                        className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        placeholder="09/28"
                      />
                    </label>
                  )}
                </>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEditorType(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
