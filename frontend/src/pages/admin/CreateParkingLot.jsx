import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  PlusSquare, 
  Cpu, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight, 
  Sparkles,
  Layers
} from 'lucide-react';
import { parkingApi } from '../../api/parkingApi';
import { parseApiError } from '../../utils/errors';
import { ParkingMap } from '../../components/ParkingMap';

export function CreateParkingLot() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingOverlay, setIsLoadingOverlay] = useState(false);
  const [result, setResult] = useState(null);
  const [createdSlots, setCreatedSlots] = useState([]);
  const [overlayError, setOverlayError] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(selected);
      setPreviewUrl(URL.createObjectURL(selected));
      setResult(null);
      setIsLoadingOverlay(false);
      setCreatedSlots([]);
      setOverlayError(null);
      setError(null);
    }
  };

  const handleCreateAnother = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setName('');
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setCreatedSlots([]);
    setOverlayError(null);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !file) {
      setError('Please enter a lot name AND select an image file before clicking Analyze.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      console.log('[CreateLot] Sending to /lots/from-image:', { name: name.trim(), file: file.name });
      const data = await parkingApi.createLotFromImage(name.trim(), file);
      console.log('[CreateLot] Success:', data);
      setResult(data);
      setIsLoadingOverlay(true);
      try {
        const slots = await parkingApi.getLotSlots(data.lot_id);
        setCreatedSlots(slots);
      } catch (slotsError) {
        setOverlayError(parseApiError(slotsError));
      } finally {
        setIsLoadingOverlay(false);
      }
    } catch (err) {
      console.error('[CreateLot] Error:', err?.response?.data || err.message);
      setError(parseApiError(err));
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6 md:p-8 border border-slate-200">
        <div className="pb-6 border-b border-slate-200">
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-widest flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Automated Infrastructure Provisioning
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-1">
            Create Parking Lot with YOLO AI
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload an overhead photo of an empty or active lot. The Python YOLO detector will automatically locate all parking bays, construct row grids, and populate the database.
          </p>
        </div>

        {/* Success Banner */}
        {result && (
          <div className="mt-6 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span>Lot Created Successfully! ID: #{result.lot_id}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 text-slate-800">
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] text-slate-600 block">TOTAL SLOTS DETECTED</span>
                <span className="text-base font-bold text-slate-900">{result.slots_created}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] text-slate-600 block">INITIAL VACANT</span>
                <span className="text-base font-bold text-emerald-700">{result.vacant}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] text-slate-600 block">INITIAL OCCUPIED</span>
                <span className="text-base font-bold text-rose-700">{result.occupied}</span>
              </div>
            </div>
            <p className="text-xs text-slate-600 pt-1">
              Green boxes are available bays; red boxes are occupied.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate(`/admin/live?lot_id=${result.lot_id}`)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Open Live Monitor <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCreateAnother}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Create another lot
              </button>
            </div>
          </div>
        )}

        {result && (
          <div className="mt-6">
            {overlayError ? (
              <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Lot created, but the detected bay overlay could not be loaded: {overlayError}
              </div>
            ) : isLoadingOverlay ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                Loading detected bay overlay…
              </div>
            ) : (
              <ParkingMap
                slots={createdSlots}
                imageSrc={previewUrl}
                title="Detected Parking Bays"
              />
            )}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-700 mt-0.5" />
            <div>
              <p className="font-bold">Lot Creation Failed</p>
              <p className="text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Analyzing Progress */}
        {isAnalyzing && (
          <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 text-sm flex items-center gap-3">
            <Cpu className="w-5 h-5 shrink-0 text-slate-600" />
            <div>
              <p className="font-bold text-slate-800">Running YOLO Detection...</p>
              <p className="text-slate-600 mt-0.5">Detecting parking bays and mapping rows. This may take 5–15 seconds.</p>
            </div>
          </div>
        )}

        {/* Creation Form */}
        {!result && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase">
                1. PARKING LOT NAME
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. North Terminal Level 2"
                className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase">
                2. PARKING LAYOUT PHOTO
              </label>
              <input
                type="file"
                required
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-sm text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Used to map the bays. Use Camera Detection later to update occupancy.
              </p>
            </div>

            {previewUrl && !result && (
              <div>
                <span className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase">
                  IMAGE PREVIEW
                </span>
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 max-h-72 bg-slate-50">
                  <img src={previewUrl} alt="Preview" className="w-full h-auto object-contain mx-auto" />
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Run YOLO analysis to see green available bays and red occupied bays.
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-600">
              * Backend uses YOLO predict_slots to automatically map rows and columns.
            </span>

            <button
              type="submit"
              disabled={isAnalyzing || !name.trim() || !file || !!result}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm uppercase tracking-wider shadow-sm transition disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Cpu className="w-4 h-4" />
              <span>{isAnalyzing ? 'Analyzing with YOLO...' : 'Analyze with YOLO & Create'}</span>
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
