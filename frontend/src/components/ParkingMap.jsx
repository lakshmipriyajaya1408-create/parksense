import React, { useRef, useEffect, useState } from 'react';
import { ParkingSlot } from './ParkingSlot';
import { Layers, Image as ImageIcon, Grid } from 'lucide-react';

export function ParkingMap({
  slots = [],
  selectedSlot = null,
  onSelectSlot,
  imageSrc = null,
  title = 'Parking Lot Layout',
  slotProbabilities = {},
}) {
  const [viewMode, setViewMode] = useState(imageSrc ? 'canvas' : 'grid');
  const canvasRef = useRef(null);

  // Group slots by row prefix (e.g., 'R1', 'R2', or 'A', 'B')
  const groupedSlots = slots.reduce((acc, slot) => {
    let rowKey = 'Other';
    if (slot.slot_number.includes('-')) {
      rowKey = slot.slot_number.split('-')[0];
    } else {
      const match = slot.slot_number.match(/^[A-Za-z]+/);
      rowKey = match ? match[0] : 'All Slots';
    }
    if (!acc[rowKey]) acc[rowKey] = [];
    acc[rowKey].push(slot);
    return acc;
  }, {});

  // Draw bounding boxes on canvas if imageSrc is supplied
  useEffect(() => {
    if (viewMode !== 'canvas' || !imageSrc || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = imageSrc;

    img.onload = () => {
      canvas.width = img.naturalWidth || 800;
      canvas.height = img.naturalHeight || 600;

      // Draw background parking image
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Draw each slot's real box coordinates: [x1, y1, x2, y2]
      slots.forEach((slot) => {
        if (!slot.box || slot.box.length < 4) return;
        const [x1, y1, x2, y2] = slot.box;
        const w = x2 - x1;
        const h = y2 - y1;
        const status = (slot.status || 'unknown').toLowerCase();
        const isSelected = selectedSlot?.id === slot.id;

        let strokeColor = '#6b7280';
        let fillColor = 'rgba(107, 114, 128, 0.25)';

        if (status === 'free' || status === 'vacant') {
          strokeColor = '#10b981';
          fillColor = 'rgba(16, 185, 129, 0.3)';
        } else if (status === 'occupied') {
          strokeColor = '#ef4444';
          fillColor = 'rgba(239, 68, 68, 0.35)';
        } else if (status === 'reserved') {
          strokeColor = '#f59e0b';
          fillColor = 'rgba(245, 158, 11, 0.35)';
        }

        if (isSelected) {
          strokeColor = '#2563eb';
          fillColor = 'rgba(0, 229, 255, 0.45)';
        }

        // Draw rectangle
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.strokeStyle = strokeColor;
        ctx.fillStyle = fillColor;
        ctx.fillRect(x1, y1, w, h);
        ctx.strokeRect(x1, y1, w, h);

        // Draw slot number label tag
        ctx.fillStyle = strokeColor;
        const tagHeight = 18;
        const tagWidth = Math.max(38, slot.slot_number.length * 9 + 8);
        ctx.fillRect(x1, Math.max(0, y1 - tagHeight), tagWidth, tagHeight);

        ctx.fillStyle = '#06090e';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(slot.slot_number, x1 + 4, Math.max(13, y1 - 4));
      });
    };
  }, [viewMode, imageSrc, slots, selectedSlot]);

  // Handle canvas click to select slot
  const handleCanvasClick = (e) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Find slot whose box contains the click
    const clicked = slots.find((s) => {
      if (!s.box || s.box.length < 4) return false;
      const [x1, y1, x2, y2] = s.box;
      return clickX >= x1 && clickX <= x2 && clickY >= y1 && clickY <= y2;
    });

    if (clicked && onSelectSlot) {
      onSelectSlot(clicked);
    }
  };

  const countByStatus = slots.reduce(
    (acc, s) => {
      const st = (s.status || 'unknown').toLowerCase();
      if (st === 'free' || st === 'vacant') acc.free++;
      else if (st === 'occupied') acc.occupied++;
      else if (st === 'reserved') acc.reserved++;
      else acc.unknown++;
      return acc;
    },
    { free: 0, occupied: 0, reserved: 0, unknown: 0 }
  );

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_4px_25px_rgba(0,0,0,0.03)]">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 tracking-wide flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            {title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Total Slots: {slots.length} | Free: <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">{countByStatus.free}</span> | Occupied: <span className="text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">{countByStatus.occupied}</span> | Reserved: <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">{countByStatus.reserved}</span>
          </p>
        </div>

        {/* View Mode Toggle if image is available */}
        {imageSrc && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs self-start sm:self-auto font-semibold">
            <button
              onClick={() => setViewMode('canvas')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition ${
                viewMode === 'canvas' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              YOLO Overlay
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition ${
                viewMode === 'grid' ? 'bg-white text-blue-700 shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              2D Grid
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="mt-5">
        {slots.length === 0 ? (
          <div className="py-16 text-center text-slate-600 text-sm">
            No slots configured for this parking lot yet.
          </div>
        ) : viewMode === 'canvas' && imageSrc ? (
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="w-full h-auto cursor-crosshair block"
              title="Click on a slot's bounding box to inspect or reserve"
            />
            <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-white/90 border border-slate-200 text-[10px] font-bold text-blue-700 backdrop-blur-sm shadow-sm">
              Click any bounding box to inspect slot
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(groupedSlots).map(([rowName, rowSlots]) => (
              <div key={rowName} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-600" />
                    Row / Section {rowName}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {rowSlots.length} spaces
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {rowSlots.map((slot) => (
                    <ParkingSlot
                      key={slot.id}
                      slot={slot}
                      isSelected={selectedSlot?.id === slot.id}
                      onClick={onSelectSlot}
                      predictedFreeProb={slotProbabilities[slot.id] ?? null}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Legend Footer */}
      <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4 font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
            <span className="text-slate-700">Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm" />
            <span className="text-slate-700">Occupied (YOLO)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm" />
            <span className="text-slate-700">Reserved</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
            <span className="text-slate-500">Unknown</span>
          </div>
        </div>

        <span className="text-xs text-slate-600">
          Direct sensor coordinates from YOLO pipeline
        </span>
      </div>
    </div>
  );
}
