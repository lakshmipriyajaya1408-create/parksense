import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Radio, RefreshCw, Upload } from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { useParkingSlots } from '../../hooks/useParkingSlots';
import { ParkingMap } from '../../components/ParkingMap';
import { LoadingState } from '../../components/LoadingState';
import { parseApiError } from '../../utils/errors';

export function Detection() {
  const [lots, setLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState('');
  const [lotsLoading, setLotsLoading] = useState(true);
  const [lotsError, setLotsError] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [detectionError, setDetectionError] = useState(null);
  const [detectionSummary, setDetectionSummary] = useState(null);

  const loadLots = useCallback(async () => {
    setLotsLoading(true);
    setLotsError(null);
    try {
      const data = await parkingApi.getLots();
      setLots(data);
      setSelectedLotId((currentId) => (
        data.some((lot) => String(lot.id) === currentId)
          ? currentId
          : data.length > 0 ? String(data[0].id) : ''
      ));
    } catch (error) {
      setLotsError(parseApiError(error));
    } finally {
      setLotsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLots();
  }, [loadLots]);

  const {
    slots,
    isLoading: slotsLoading,
    error: slotsError,
    wsStatus,
    refetch,
  } = useParkingSlots(selectedLotId);
  const currentLot = lots.find((lot) => String(lot.id) === selectedLotId);

  const handleImageDetection = async (event) => {
    event.preventDefault();
    if (!selectedLotId || !imageFile) return;
    setIsAnalyzing(true);
    setDetectionError(null);
    setDetectionSummary(null);
    try {
      const results = await parkingApi.detectSlots(Number(selectedLotId), imageFile);
      setDetectionSummary({
        total: results.length,
        occupied: results.filter((item) => item.state === 'occupied').length,
        vacant: results.filter((item) => item.state === 'vacant').length,
        unknown: results.filter((item) => item.state === 'unknown').length,
      });
      await refetch();
    } catch (error) {
      setDetectionError(parseApiError(error));
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="glass-panel rounded-3xl p-6 border border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-widest flex items-center gap-2">
            <Radio className="w-4 h-4" /> Parking slot status
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Current Lot Detection</h1>
          <p className="text-sm text-slate-600 mt-1">
            View the saved bay states for a lot. No image upload is needed on this page.
          </p>
        </div>
        <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
          wsStatus === 'connected'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-slate-100 text-slate-600 border border-slate-200'
        }`}>
          <span className={`h-2 w-2 rounded-full ${
            wsStatus === 'connected' ? 'bg-emerald-500' : 'bg-slate-400'
          }`} />
          {wsStatus === 'connected' ? 'Live updates connected' : 'Live updates disconnected'}
        </div>
      </header>

      {lotsLoading ? (
        <LoadingState message="Loading parking lots..." />
      ) : lotsError ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Could not load parking lots: {lotsError}
          <button type="button" onClick={loadLots} className="ml-3 font-semibold underline">
            Try again
          </button>
        </div>
      ) : lots.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          No parking lots have been created yet.
        </div>
      ) : (
        <>
          <section className="glass-panel rounded-2xl p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-end gap-3">
            <label className="flex-1 text-xs font-semibold text-slate-600">
              PARKING LOT
              <select
                value={selectedLotId}
                onChange={(event) => setSelectedLotId(event.target.value)}
                className="mt-1 block w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {lots.map((lot) => (
                  <option key={lot.id} value={lot.id}>
                    {lot.name} ({lot.total_slots} slots)
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={refetch}
              disabled={!selectedLotId || slotsLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${slotsLoading ? 'animate-spin' : ''}`} />
              Refresh slots
            </button>
          </section>

          <form
            onSubmit={handleImageDetection}
            className="glass-panel rounded-2xl border border-slate-200 p-4 space-y-3"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-800">Analyze a parking image</h2>
              <p className="mt-1 text-xs text-slate-600">
                Use the same camera angle, framing, and image dimensions as the saved lot layout. Different viewpoints may not line up with the saved slot regions.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex-1 text-xs font-semibold text-slate-600">
                IMAGE
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(event) => {
                    setImageFile(event.target.files?.[0] || null);
                    setDetectionSummary(null);
                    setDetectionError(null);
                  }}
                  className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-700"
                />
              </label>
              <button
                type="submit"
                disabled={!imageFile || isAnalyzing || slotsLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                {isAnalyzing ? 'Analyzing image…' : 'Analyze image'}
              </button>
            </div>
            {detectionError && (
              <p role="alert" className="flex items-start gap-2 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {detectionError}
              </p>
            )}
            {detectionSummary && (
              <p role="status" className="text-xs font-medium text-slate-700">
                Image checked: {detectionSummary.occupied} occupied, {detectionSummary.vacant} vacant, {detectionSummary.unknown} unknown
                {' '}({detectionSummary.total} slots). Unknown means the model did not confidently match a slot.
              </p>
            )}
          </form>

          {slotsLoading ? (
            <LoadingState message="Loading slot status..." />
          ) : slotsError ? (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              Could not load slot status: {slotsError}
              <button type="button" onClick={refetch} className="ml-3 font-semibold underline">
                Try again
              </button>
            </div>
          ) : (
            <ParkingMap
              slots={slots}
              title={`${currentLot?.name || 'Parking Lot'} Slot Status`}
            />
          )}
        </>
      )}
    </div>
  );
}
