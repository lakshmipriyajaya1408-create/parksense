import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  X, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 
  Car,
  ToggleLeft,
  ToggleRight,
  Sliders
} from 'lucide-react';
import { parkingApi } from '../api/parkingApi';

export function SlotManager({ lotId, lotName, onSlotsChanged, onSlotDataChanged }) {
  const [slots, setSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  // Modal / Form states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newSlotNumber, setNewSlotNumber] = useState('');
  const [newState, setNewState] = useState('vacant');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit state
  const [editingSlot, setEditingSlot] = useState(null);
  const [editSlotNumber, setEditSlotNumber] = useState('');
  const [editState, setEditState] = useState('vacant');

  // Delete confirm state
  const [deletingSlot, setDeletingSlot] = useState(null);

  const fetchSlots = async () => {
    if (!lotId || lotId === 'all') return;
    setIsLoading(true);
    try {
      const data = await parkingApi.getLotSlots(lotId);
      const loadedSlots = data || [];
      setSlots(loadedSlots);
      onSlotDataChanged?.(String(lotId), loadedSlots);
    } catch (err) {
      console.error('Failed to load slots for lot', lotId, err);
      onSlotDataChanged?.(String(lotId), null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, [lotId]);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Add a new parking slot
  const handleAddSlot = async (e) => {
    e.preventDefault();
    if (!newSlotNumber.trim()) return;

    setIsSubmitting(true);
    try {
      await parkingApi.addSlot(lotId, {
        slot_number: newSlotNumber.trim(),
        detected_state: newState,
        polygon_coords: [10.0, 10.0, 80.0, 120.0],
      });
      showFeedback('success', `Slot "${newSlotNumber.trim()}" added successfully! Now live in Customer App.`);
      setNewSlotNumber('');
      setNewState('vacant');
      setIsAddOpen(false);
      await fetchSlots();
      if (onSlotsChanged) onSlotsChanged();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to add parking slot';
      showFeedback('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick toggle between Vacant and Occupied
  const handleToggleState = async (slot) => {
    const nextState = slot.status === 'occupied' ? 'vacant' : 'occupied';
    try {
      await parkingApi.updateSlot(lotId, slot.id, {
        detected_state: nextState,
      });
      showFeedback(
        'success',
        `Slot "${slot.slot_number}" updated to ${nextState.toUpperCase()}. Customer page synchronized.`
      );
      await fetchSlots();
      if (onSlotsChanged) onSlotsChanged();
    } catch (err) {
      showFeedback('error', err.response?.data?.detail || 'Failed to toggle slot state');
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (slot) => {
    setEditingSlot(slot);
    setEditSlotNumber(slot.slot_number);
    setEditState(slot.status === 'occupied' ? 'occupied' : 'vacant');
  };

  // Save Edit Slot
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingSlot || !editSlotNumber.trim()) return;

    setIsSubmitting(true);
    try {
      await parkingApi.updateSlot(lotId, editingSlot.id, {
        slot_number: editSlotNumber.trim(),
        detected_state: editState,
      });
      showFeedback('success', `Slot "${editSlotNumber.trim()}" updated successfully! Synchronized with customer page.`);
      setEditingSlot(null);
      await fetchSlots();
      if (onSlotsChanged) onSlotsChanged();
    } catch (err) {
      showFeedback('error', err.response?.data?.detail || 'Failed to update slot');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Slot
  const handleConfirmDelete = async () => {
    if (!deletingSlot) return;

    setIsSubmitting(true);
    try {
      await parkingApi.deleteSlot(lotId, deletingSlot.id);
      showFeedback('success', `Slot "${deletingSlot.slot_number}" deleted. Customer view updated.`);
      setDeletingSlot(null);
      await fetchSlots();
      if (onSlotsChanged) onSlotsChanged();
    } catch (err) {
      showFeedback('error', err.response?.data?.detail || 'Failed to delete slot');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!lotId || lotId === 'all') {
    return (
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] text-center">
        <Layers className="w-8 h-8 text-blue-500 mx-auto mb-2 opacity-80" />
        <p className="text-sm text-slate-800 font-extrabold">Select a Specific Parking Lot Above</p>
        <p className="text-xs text-slate-500 mt-1">
          Choose a parking facility (e.g. Gateway Parking, Transit Parking) to manage its individual bays.
        </p>
      </div>
    );
  }

  const vacantCount = slots.filter((s) => s.status === 'free' || s.status === 'vacant').length;
  const occupiedCount = slots.filter((s) => s.status === 'occupied').length;
  const reservedCount = slots.filter((s) => s.status === 'reserved').length;

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)] overflow-hidden">
      {/* Card Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-wide">
                Parking Slot Management — {lotName || `Lot #${lotId}`}
              </h3>
              <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200 font-bold">
                {slots.length} Bays Total
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Add, edit, or delete bays. Changes update backend database and customer view immediately.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={fetchSlots}
            disabled={isLoading}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-400 transition shadow-xs"
            title="Refresh slots"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => {
              setNewSlotNumber(`P${slots.length + 1}`);
              setIsAddOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Slot</span>
          </button>
        </div>
      </div>

      {/* Real-time sync feedback banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b animate-in fade-in duration-150 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Summary Mini Bar */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-4 font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Vacant: <strong className="text-emerald-700">{vacantCount}</strong></span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Occupied: <strong className="text-rose-700">{occupiedCount}</strong></span>
          </span>
          {reservedCount > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Reserved: <strong className="text-amber-700">{reservedCount}</strong></span>
            </span>
          )}
        </div>
        <span className="text-[10px] text-slate-400 hidden sm:inline">
          Live sync with Customer Web App active
        </span>
      </div>

      {/* Slots Grid */}
      <div className="p-4">
        {isLoading && slots.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
            Loading slots telemetry...
          </div>
        ) : slots.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 space-y-2">
            <p>No parking slots configured for this lot yet.</p>
            <button
              onClick={() => {
                setNewSlotNumber('P1');
                setIsAddOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-100 transition"
            >
              + Create First Slot (P1)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {slots.map((slot) => {
              const isOccupied = slot.status === 'occupied';
              const isReserved = slot.status === 'reserved';
              const isFree = slot.status === 'free' || slot.status === 'vacant';

              return (
                <div
                  key={slot.id}
                  className={`rounded-2xl p-3.5 border transition duration-150 relative flex flex-col justify-between ${
                    isOccupied
                      ? 'bg-rose-50/70 border-rose-200 shadow-xs'
                      : isReserved
                      ? 'bg-amber-50/70 border-amber-200 shadow-xs'
                      : 'bg-white border-slate-200/80 hover:border-blue-400 shadow-xs'
                  }`}
                >
                  {/* Top: Slot Number & Status Badge */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-slate-900 tracking-wider flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-blue-600" />
                      <span>{slot.slot_number}</span>
                    </span>

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${
                        isOccupied
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : isReserved
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isOccupied
                            ? 'bg-rose-500'
                            : isReserved
                            ? 'bg-amber-500'
                            : 'bg-emerald-500 '
                        }`}
                      />
                      <span>{isOccupied ? 'OCCUPIED' : isReserved ? 'RESERVED' : 'VACANT'}</span>
                    </span>
                  </div>

                  {/* Middle: Quick State Switcher */}
                  <div className="my-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Sensor:</span>
                    <button
                      onClick={() => handleToggleState(slot)}
                      className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-bold transition flex items-center gap-1 ${
                        isOccupied
                          ? 'bg-rose-100 border-rose-300 text-rose-800 hover:bg-rose-200'
                          : 'bg-emerald-100 border-emerald-300 text-emerald-800 hover:bg-emerald-200'
                      }`}
                      title="Click to toggle between Vacant and Occupied"
                    >
                      <span>{isOccupied ? '🔴 In Bay' : '🟢 Free'}</span>
                      <span className="opacity-70 text-[9px]">(toggle)</span>
                    </button>
                  </div>

                  {/* Bottom: Action Buttons (Edit / Delete) */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => handleOpenEdit(slot)}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold transition flex items-center gap-1"
                      title="Edit slot"
                    >
                      <Edit3 className="w-3 h-3 text-blue-600" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => setDeletingSlot(slot)}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-600 text-[11px] font-semibold transition flex items-center gap-1"
                      title="Delete slot"
                    >
                      <Trash2 className="w-3 h-3 text-rose-500" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ADD SLOT MODAL */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white border border-slate-100 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" />
                <h4 className="text-sm font-extrabold text-slate-900">Add New Parking Slot</h4>
              </div>
              <button
                onClick={() => setIsAddOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSlot} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">
                  Slot Bay Identifier:
                </label>
                <input
                  type="text"
                  required
                  value={newSlotNumber}
                  onChange={(e) => setNewSlotNumber(e.target.value)}
                  placeholder="e.g. P7, A-09, VIP-01"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">
                  Initial Detected State:
                </label>
                <select
                  value={newState}
                  onChange={(e) => setNewState(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-semibold"
                >
                  <option value="vacant">🟢 Vacant (Free for customer booking)</option>
                  <option value="occupied">🔴 Occupied (Vehicle already in bay)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-blue-500/25"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Create Bay</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SLOT MODAL */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white border border-slate-100 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-blue-600" />
                <h4 className="text-sm font-extrabold text-slate-900">
                  Edit Slot: {editingSlot.slot_number}
                </h4>
              </div>
              <button
                onClick={() => setEditingSlot(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">
                  Slot Identifier:
                </label>
                <input
                  type="text"
                  required
                  value={editSlotNumber}
                  onChange={(e) => setEditSlotNumber(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">
                  Detected State:
                </label>
                <select
                  value={editState}
                  onChange={(e) => setEditState(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-semibold"
                >
                  <option value="vacant">🟢 Vacant (Available in Customer App)</option>
                  <option value="occupied">🔴 Occupied (Blocked in Customer App)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-blue-500/25"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deletingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white border border-rose-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-rose-600 font-bold text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="font-extrabold text-slate-900">Delete Parking Slot?</h4>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete bay{' '}
              <strong className="text-slate-900 font-bold bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {deletingSlot.slot_number}
              </strong>
              ?
            </p>
            <p className="text-[11px] text-slate-500">
              This bay will be removed from the database and customer reservation view immediately.
            </p>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingSlot(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-rose-500/25"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Delete Slot</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
