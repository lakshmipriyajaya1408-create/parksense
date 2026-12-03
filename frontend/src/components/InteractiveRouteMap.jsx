import React, { useState } from 'react';
import { 
  MapPin, 
  Car, 
  Navigation, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Footprints, 
  Clock, 
  DollarSign, 
  ShieldCheck, 
  ArrowRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Info,
  Compass
} from 'lucide-react';

export function InteractiveRouteMap({ 
  results, 
  selectedLot, 
  onSelectLot, 
  onBookSlot 
}) {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'driving' | 'walking'
  const [hoveredMarker, setHoveredMarker] = useState(null);

  const destination = results?.destination || 'Kapaleeshwarar Temple';
  const recs = results?.recommendations || [];
  
  // Find recommended alternative and full lot
  const topRec = recs.find((r) => !r.is_full && r.predicted_free_slots > 0) || recs[0];
  const fullLot = recs.find((r) => r.is_full || r.predicted_free_slots === 0);
  const isDestFull = results?.is_destination_parking_full ?? (fullLot !== undefined);

  // Focus lot
  const activeLot = selectedLot || topRec;

  // Zoom controls
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.2, 1.8));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.2, 0.8));
  const handleResetZoom = () => setZoomLevel(1);

  return (
    <div className="relative w-full rounded-3xl overflow-hidden border border-blue-500/30 shadow-sm bg-[#070d18]">
      {/* Map Control Bar / Legend Header */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[11px] font-mono">
          <span className="flex items-center gap-1 text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm" /> Full
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm" /> Limited
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm" /> Free
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-blue-300 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shadow-sm " /> AI Pick
          </span>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center bg-slate-950/90 backdrop-blur-md rounded-xl border border-slate-800 p-1">
          <button
            onClick={handleZoomIn}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetZoom}
            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800 transition text-[11px] font-mono px-2"
            title="Reset Map"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Top Visual Route Flow Indicator */}
      <div className="absolute top-4 left-4 z-20 hidden md:flex items-center gap-2 bg-slate-950/90 backdrop-blur-md px-4 py-2 rounded-2xl border border-blue-500/40 text-xs font-mono shadow-lg">
        <span className="text-slate-400 flex items-center gap-1.5 font-bold">
          <Compass className="w-3.5 h-3.5 text-blue-400" />
          Current Location
        </span>
        <span className="text-blue-400 font-extrabold">➔</span>
        <span className="text-blue-300 font-bold flex items-center gap-1.5 bg-blue-950/80 px-2 py-0.5 rounded-lg border border-blue-700/60 shadow-sm">
          <Car className="w-3.5 h-3.5 text-blue-400" />
          {topRec?.name || 'Recommended Parking'}
        </span>
        <span className="text-amber-400 font-extrabold">➔</span>
        <span className="text-amber-300 font-bold flex items-center gap-1.5 bg-amber-950/80 px-2 py-0.5 rounded-lg border border-amber-700/60">
          <span>🛕</span>
          {destination}
        </span>
      </div>

      {/* FLOATING AI RECOMMENDATION CARD OVER MAP */}
      <div className="absolute bottom-6 left-6 z-20 max-w-sm sm:max-w-md w-full pointer-events-auto">
        <div className="glass-panel rounded-3xl p-5 border border-blue-400/50 shadow-sm bg-slate-950/92 backdrop-blur-xl">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 text-sm">
                🤖
              </span>
              <div>
                <h3 className="text-xs font-mono font-bold text-blue-300 uppercase tracking-wider">
                  AI Parking Recommendation
                </h3>
                <span className="text-[10px] font-mono text-slate-400">
                  Smart Real-time Proximity Resolver
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30 ">
              LIVE ASSIST
            </span>
          </div>

          {/* Parking Full Alert Banner */}
          {isDestFull && (
            <div className="mt-3 p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/50 text-rose-300 text-xs font-mono flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0 shadow-sm " />
              <div>
                <p className="font-bold text-rose-200">
                  Parking near your destination is currently full.
                </p>
                <p className="text-[10px] text-rose-300/80">
                  {fullLot?.name || 'Closest facility'} has 0 bays available. AI rerouted you to nearest walk-in slot.
                </p>
              </div>
            </div>
          )}

          {/* Best Nearby Option Found Card */}
          <div className="mt-3 p-3.5 rounded-2xl bg-slate-900/90 border border-blue-500/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-widest text-blue-400 font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Best nearby option found
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                High availability confidence
              </span>
            </div>

            <div>
              <div className="text-base font-extrabold text-white flex items-center gap-1.5">
                <span>Parking:</span>
                <span className="text-blue-300 underline decoration-blue-500/50 underline-offset-4">
                  {topRec?.name || 'Mylapore Parking Zone A'}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                {topRec?.location || 'Luz Church Road, Mylapore'}
              </p>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-4 gap-2 pt-1 font-mono text-center">
              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[9px] text-slate-500 block uppercase">AVAILABLE</span>
                <span className="text-xs font-bold text-emerald-400">
                  {topRec?.predicted_free_slots ?? 5} slots
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[9px] text-slate-500 block uppercase">DISTANCE</span>
                <span className="text-xs font-bold text-blue-400">
                  {topRec?.walking_distance_meters ?? 800} m
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[9px] text-slate-500 block uppercase">WALK TIME</span>
                <span className="text-xs font-bold text-amber-400">
                  {topRec?.walking_time_minutes ?? 10} min
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[9px] text-slate-500 block uppercase">HOURLY RATE</span>
                <span className="text-xs font-bold text-slate-200">
                  ₹{topRec?.hourly_rate ?? 30}/hr
                </span>
              </div>
            </div>

            {/* Walking instructions banner */}
            <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-300 text-[11px] font-mono flex items-center gap-2">
              <Footprints className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Walk {topRec?.walking_distance_meters ?? 800} m</strong> to your destination after parking.
              </span>
            </div>

            {/* Action Button */}
            <div className="pt-1 flex gap-2">
              <button
                onClick={() => onBookSlot && onBookSlot(topRec)}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-slate-950 font-bold text-xs uppercase tracking-wider font-mono shadow-sm transition flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>Navigate to Parking</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN VECTOR MAP SVG CANVAS */}
      <div className="w-full h-[540px] md:h-[620px] overflow-hidden relative select-none">
        <svg
          viewBox="0 0 1000 650"
          className="w-full h-full transition-transform duration-300 origin-center"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          <defs>
            {/* Gradients */}
            <linearGradient id="driveGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id="walkGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.9" />
            </linearGradient>

            {/* Pattern for city terrain grid */}
            <pattern id="cityGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#131e32" strokeWidth="0.8" />
            </pattern>
          </defs>

          {/* Base Grid Background */}
          <rect width="1000" height="650" fill="#070d18" />
          <rect width="1000" height="650" fill="url(#cityGrid)" />

          {/* City Parks / Greeneries */}
          <path
            d="M 680,180 Q 750,150 820,200 Q 850,280 770,300 Q 690,320 680,180 Z"
            fill="#0b241c"
            stroke="#10b981"
            strokeWidth="0.5"
            strokeOpacity="0.3"
          />
          <text x="730" y="240" fill="#10b981" opacity="0.4" fontSize="10" fontFamily="monospace">
            TEMPLE GARDENS
          </text>

          {/* Kapaleeshwarar Temple Tank / Water Pond ("Teppakulam") */}
          <rect
            x="640"
            y="350"
            width="120"
            height="110"
            rx="12"
            fill="#09283f"
            stroke="#2563eb"
            strokeWidth="1.5"
            strokeOpacity="0.4"
          />
          <rect
            x="685"
            y="390"
            width="30"
            height="30"
            rx="4"
            fill="#0e3d5f"
            stroke="#2563eb"
            strokeWidth="1"
            strokeOpacity="0.6"
          />
          <text x="655" y="480" fill="#2563eb" opacity="0.7" fontSize="10" fontFamily="monospace" fontWeight="bold">
            TEMPLE TANK (TEPPAKULAM)
          </text>

          {/* City Urban Blocks */}
          <g fill="#0e1726" stroke="#1c2b44" strokeWidth="1">
            <rect x="80" y="100" width="160" height="110" rx="8" />
            <rect x="280" y="90" width="180" height="120" rx="8" />
            <rect x="500" y="80" width="140" height="130" rx="8" />

            <rect x="70" y="250" width="170" height="140" rx="8" />
            <rect x="280" y="250" width="150" height="150" rx="8" />
            <rect x="470" y="250" width="130" height="140" rx="8" />

            <rect x="90" y="440" width="160" height="130" rx="8" />
            <rect x="290" y="440" width="160" height="140" rx="8" />
            <rect x="480" y="430" width="120" height="150" rx="8" />

            <rect x="810" y="340" width="140" height="150" rx="8" />
          </g>

          {/* Road Network (Background City Highways and Streets) */}
          <g stroke="#21324c" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* North-South Corridors */}
            <path d="M 60,60 L 60,620" />
            <path d="M 260,50 L 260,620" />
            <path d="M 450,50 L 450,620" />
            <path d="M 620,50 L 620,620" />
            <path d="M 790,50 L 790,620" />

            {/* East-West Corridors */}
            <path d="M 40,70 L 960,70" />
            <path d="M 40,230 L 960,230" />
            <path d="M 40,410 L 960,410" />
            <path d="M 40,600 L 960,600" />
          </g>

          {/* Street Inner Centerlines */}
          <g stroke="#0f1929" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M 60,60 L 60,620" />
            <path d="M 260,50 L 260,620" />
            <path d="M 450,50 L 450,620" />
            <path d="M 620,50 L 620,620" />
            <path d="M 790,50 L 790,620" />
            <path d="M 40,70 L 960,70" />
            <path d="M 40,230 L 960,230" />
            <path d="M 40,410 L 960,410" />
            <path d="M 40,600 L 960,600" />
          </g>

          {/* Street Name Labels */}
          <g fill="#475569" fontSize="9" fontFamily="monospace" letterSpacing="2">
            <text x="270" y="160" transform="rotate(90, 270, 160)">ANNA SALAI LINK ROAD</text>
            <text x="460" y="320" transform="rotate(90, 460, 320)">KUTCHERY ROAD</text>
            <text x="630" y="140" transform="rotate(90, 630, 140)">LUZ CHURCH ROAD</text>
            <text x="800" y="440" transform="rotate(90, 800, 440)">SOUTH MADA STREET</text>
            <text x="280" y="225">NORTH MADA STREET</text>
            <text x="480" y="405">EAST MADA STREET</text>
            <text x="100" y="65">MOUNT ROAD CORRIDOR</text>
          </g>

          {/* ============================================================== */}
          {/* 🚗 1. DRIVING ROUTE (Current Location -> Recommended Parking) */}
          {/* Current Location: (140, 520) -> Mylapore Parking Zone A: (480, 230) */}
          {/* ============================================================== */}
          <g id="driving-route">
            {/* Animated Solid/Dashed Driving Path */}
            <path
              d="M 140,520 L 260,520 L 260,410 L 450,410 L 450,230 L 490,230"
              fill="none"
              stroke="url(#driveGradient)"
              strokeWidth="4"
              strokeDasharray="8 6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-dash-flow"
            />

            {/* Moving Car Marker Badge along the driving route */}
            <g transform="translate(350, 410)">
              <circle r="14" fill="#2563eb" />
              <circle r="11" fill="#070d18" />
              <text x="-6" y="4" fontSize="11">🚗</text>
            </g>
            <g transform="translate(290, 395)">
              <rect x="0" y="0" width="130" height="20" rx="6" fill="#081729" stroke="#2563eb" strokeWidth="1" />
              <text x="8" y="14" fill="#60a5fa" fontSize="9" fontFamily="monospace" fontWeight="bold">
                🚗 Driving Route (12m)
              </text>
            </g>
          </g>

          {/* ============================================================== */}
          {/* 🚶 2. WALKING ROUTE (Recommended Parking -> Destination)       */}
          {/* From Parking Zone A (490, 230) to Kapaleeshwarar Temple (770, 230) */}
          {/* Distance: 800 meters, 10 min walk                              */}
          {/* ============================================================== */}
          <g id="walking-route">
            {/* Animated Walking Dotted Line */}
            <path
              d="M 490,230 L 620,230 L 770,230"
              fill="none"
              stroke="url(#walkGradient)"
              strokeWidth="3.5"
              strokeDasharray="5 5"
              strokeLinecap="round"
              className="animate-dash-walk"
            />

            {/* Walking badge icon */}
            <g transform="translate(630, 215)">
              <rect x="-10" y="-12" width="135" height="24" rx="12" fill="#1f1406" stroke="#f59e0b" strokeWidth="1.2" />
              <text x="0" y="4" fill="#fbbf24" fontSize="10" fontFamily="monospace" fontWeight="bold">
                🚶 Walk 800m (10 min)
              </text>
            </g>
          </g>

          {/* ============================================================== */}
          {/* 📍 CURRENT USER LOCATION MARKER                                 */}
          {/* Position: (140, 520)                                           */}
          {/* ============================================================== */}
          <g transform="translate(140, 520)" className="cursor-pointer">
            <circle r="8" fill="#2563eb" />
            <circle r="4" fill="#ffffff" />

            {/* Label */}
            <g transform="translate(-50, 18)">
              <rect x="0" y="0" width="100" height="20" rx="6" fill="#06090e" stroke="#2563eb" strokeWidth="1" />
              <text x="10" y="14" fill="#60a5fa" fontSize="9" fontFamily="monospace" fontWeight="bold">
                📍 You Are Here
              </text>
            </g>
          </g>

          {/* ============================================================== */}
          {/* 🔴 RED MARKER: Closest Parking (FULL - Kapaleeshwarar Parking) */}
          {/* Position: (750, 290) - Right next to Temple                    */}
          {/* ============================================================== */}
          <g 
            transform="translate(750, 290)" 
            className="cursor-pointer group"
            onClick={() => fullLot && onSelectLot && onSelectLot(fullLot)}
          >
            <circle r="14" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
            <text x="-4" y="4" fill="#ffffff" fontSize="10" fontWeight="bold">P</text>

            {/* Full badge label */}
            <g transform="translate(-65, -34)">
              <rect x="0" y="0" width="130" height="26" rx="8" fill="#2d0606" stroke="#ef4444" strokeWidth="1.2" />
              <circle cx="12" cy="13" r="4" fill="#ef4444" />
              <text x="22" y="17" fill="#fca5a5" fontSize="10" fontFamily="monospace" fontWeight="bold">
                🔴 FULL (0 Bays)
              </text>
            </g>
            <text x="-55" y="24" fill="#f87171" fontSize="9" fontFamily="monospace">
              Temple Gate (100m)
            </text>
          </g>

          {/* ============================================================== */}
          {/* 🔵 BLUE HIGHLIGHTED MARKER: AI Recommended Alternative Parking */}
          {/* Mylapore Parking Zone A: (490, 230)                            */}
          {/* ============================================================== */}
          <g 
            transform="translate(490, 230)" 
            className="cursor-pointer"
            onClick={() => onSelectLot && onSelectLot(topRec)}
          >
            <circle r="22" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
            <circle r="16" fill="#3b82f6" />
            <text x="-5" y="5" fill="#070d18" fontSize="12" fontWeight="bold">P</text>

            {/* Floating Top AI Pick Label */}
            <g transform="translate(-90, -42)">
              <rect 
                x="0" 
                y="0" 
                width="180" 
                height="30" 
                rx="8" 
                fill="#0f172a" 
                stroke="#3b82f6" 
                strokeWidth="1.5" 
              />
              <circle cx="14" cy="15" r="4" fill="#3b82f6" />
              <text x="25" y="19" fill="#93c5fd" fontSize="10" fontFamily="monospace" fontWeight="bold">
                ★ AI PICK (5 BAYS FREE)
              </text>
            </g>

            {/* Subtext info */}
            <g transform="translate(-70, 26)">
              <rect x="0" y="0" width="140" height="18" rx="4" fill="#070d18" stroke="#0e3d5f" strokeWidth="1" />
              <text x="6" y="13" fill="#3b82f6" fontSize="9" fontFamily="monospace">
                Mylapore Zone A • 800m
              </text>
            </g>
          </g>

          {/* ============================================================== */}
          {/* 🛕 DESTINATION MARKER: Kapaleeshwarar Temple                   */}
          {/* Position: (770, 230)                                           */}
          {/* ============================================================== */}
          <g transform="translate(770, 230)" className="cursor-pointer">
            <circle r="18" fill="#451a03" stroke="#f59e0b" strokeWidth="2" />
            <text x="-8" y="6" fontSize="14">🛕</text>

            {/* Destination Name Banner */}
            <g transform="translate(-105, -36)">
              <rect x="0" y="0" width="210" height="26" rx="8" fill="#2d1303" stroke="#f59e0b" strokeWidth="1.2" />
              <text x="12" y="17" fill="#fbbf24" fontSize="10" fontFamily="monospace" fontWeight="bold">
                🛕 {destination.toUpperCase()}
              </text>
            </g>
            <text x="-40" y="32" fill="#fde68a" fontSize="9" fontFamily="monospace">
              Final Destination
            </text>
          </g>

          {/* Additional Map Lots (Green/Yellow Markers for realism) */}
          {/* Demo Lot: (260, 140) */}
          <g transform="translate(260, 140)" className="cursor-pointer opacity-80 hover:opacity-100">
            <circle r="12" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
            <text x="-4" y="4" fill="#ffffff" fontSize="9" fontWeight="bold">P</text>
            <g transform="translate(-40, -20)">
              <rect x="0" y="0" width="80" height="16" rx="4" fill="#061f18" stroke="#10b981" strokeWidth="0.8" />
              <text x="6" y="11" fill="#34d399" fontSize="8" fontFamily="monospace">
                Demo (6 free)
              </text>
            </g>
          </g>

          {/* Nugambakkam / Dean: (450, 520) */}
          <g transform="translate(450, 520)" className="cursor-pointer opacity-80 hover:opacity-100">
            <circle r="12" fill="#451a03" stroke="#f59e0b" strokeWidth="1.5" />
            <text x="-4" y="4" fill="#ffffff" fontSize="9" fontWeight="bold">P</text>
            <g transform="translate(-50, -20)">
              <rect x="0" y="0" width="100" height="16" rx="4" fill="#2d1303" stroke="#f59e0b" strokeWidth="0.8" />
              <text x="6" y="11" fill="#fbbf24" fontSize="8" fontFamily="monospace">
                Nungambakkam
              </text>
            </g>
          </g>
        </svg>
      </div>

      {/* Map Footer Bar with Walking ETA and Direct Navigation */}
      <div className="p-4 bg-slate-950/90 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Footprints className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block uppercase">
              RECOMMENDED PEDESTRIAN ROUTE
            </span>
            <span className="text-slate-200 font-bold">
              Park at <span className="text-blue-400">{topRec?.name || 'Mylapore Parking Zone A'}</span> ➔ Walk {topRec?.walking_distance_meters ?? 800}m (~{topRec?.walking_time_minutes ?? 10} mins) via North Mada St to 🛕 {destination}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onBookSlot && onBookSlot(topRec)}
            className="px-5 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition shadow-sm flex items-center gap-1.5"
          >
            <Car className="w-3.5 h-3.5" />
            <span>Book Slot at Zone A</span>
          </button>
        </div>
      </div>
    </div>
  );
}
