import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Navigation,
  MapPin,
  Car,
  Footprints,
  Sparkles,
  RefreshCw,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

// Dedicated Popup button that uses native DOM listeners to bypass Leaflet's event stopPropagation
function PopupButton({ onClick, children, className }) {
  const btnRef = useRef(null);

  useEffect(() => {
    const el = btnRef.current;
    if (!el) return;

    const handleAction = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (onClick) onClick(e);
    };

    el.addEventListener('click', handleAction);
    el.addEventListener('touchend', handleAction);

    return () => {
      el.removeEventListener('click', handleAction);
      el.removeEventListener('touchend', handleAction);
    };
  }, [onClick]);

  return (
    <button ref={btnRef} type="button" className={className}>
      {children}
    </button>
  );
}

// Fix Leaflet default icon issue with bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom SVG icon factory
function createSvgIcon(color, label, size = 36) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;
      background:${color};transform:rotate(-45deg);border:3px solid white;
      box-shadow:0 4px 12px rgba(0,0,0,0.25);
      display:flex;align-items:center;justify-content:center;
    "><span style="transform:rotate(45deg);font-size:${size * 0.4}px;">${label}</span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
}

const ICONS = {
  current: createSvgIcon('#2563eb', '📍', 40),
  full:    createSvgIcon('#ef4444', '🔴', 36),
  ai:      createSvgIcon('#7c3aed', '⭐', 40),
  avail:   createSvgIcon('#16a34a', '🟢', 32),
  dest:    createSvgIcon('#f59e0b', '📌', 36),
};

// Chennai area default coords (fallback)
const CHENNAI_DEFAULTS = {
  'marina beach':          { lat: 13.0500, lng: 80.2824 },
  'kapaleeshwarar temple': { lat: 13.0339, lng: 80.2694 },
  'kapaleeshwar temple':   { lat: 13.0339, lng: 80.2694 },
  'kapaleeswarar temple':  { lat: 13.0339, lng: 80.2694 },
  'kapalleshwar temple':   { lat: 13.0339, lng: 80.2694 },
  'kapaleshwar temple':    { lat: 13.0339, lng: 80.2694 },
  'chennai central':       { lat: 13.0827, lng: 80.2707 },
  't. nagar':              { lat: 13.0418, lng: 80.2341 },
  't nagar':               { lat: 13.0418, lng: 80.2341 },
  'anna nagar':            { lat: 13.0850, lng: 80.2101 },
  'velachery':             { lat: 12.9815, lng: 80.2180 },
  'adyar':                 { lat: 13.0012, lng: 80.2565 },
  'mylapore':              { lat: 13.0339, lng: 80.2694 },
  'nungambakkam':          { lat: 13.0604, lng: 80.2496 },
  'egmore':                { lat: 13.0732, lng: 80.2609 },
  'vadapalani':            { lat: 13.0506, lng: 80.2124 },
  'tambaram':              { lat: 12.9249, lng: 80.1000 },
  'porur':                 { lat: 13.0382, lng: 80.1565 },
  'omr':                   { lat: 12.9010, lng: 80.2279 },
  'apollo hospital':       { lat: 13.0583, lng: 80.2520 },
  'kilpauk medical':       { lat: 13.0784, lng: 80.2435 },
  'forum vijaya':          { lat: 13.0506, lng: 80.2104 },
  'express avenue':        { lat: 13.0592, lng: 80.2642 },
  'besant nagar':          { lat: 13.0002, lng: 80.2719 },
  'thiruvanmiyur':         { lat: 12.9830, lng: 80.2594 },
  'chennai airport':       { lat: 12.9941, lng: 80.1709 },
  'meenambakkam':          { lat: 12.9941, lng: 80.1709 },
  'chromepet':             { lat: 12.9516, lng: 80.1419 },
  'ashok nagar':           { lat: 13.0375, lng: 80.2122 },
  'sholinganallur':        { lat: 12.9010, lng: 80.2279 },
  'perambur':              { lat: 13.1104, lng: 80.2321 },
  'guindy':                { lat: 13.0067, lng: 80.2206 },
  'ambattur':              { lat: 13.1143, lng: 80.1548 },
  'avadi':                 { lat: 13.1147, lng: 80.1098 },
  'pallavaram':            { lat: 12.9676, lng: 80.1491 },
  'ecr':                   { lat: 12.9107, lng: 80.2508 },
  'spencer plaza':         { lat: 13.0629, lng: 80.2590 },
  'saidapet':              { lat: 13.0213, lng: 80.2231 },
  'kk nagar':              { lat: 13.0410, lng: 80.1980 },
  'perungudi':             { lat: 12.9604, lng: 80.2461 },
  'thoraipakkam':          { lat: 12.9416, lng: 80.2362 },
  'medavakkam':            { lat: 12.9172, lng: 80.1920 },
  'korattur':              { lat: 13.1081, lng: 80.1835 },
  'padi':                  { lat: 13.0965, lng: 80.1845 },
  'villivakkam':           { lat: 13.1125, lng: 80.2060 },
  'kolathur':              { lat: 13.1240, lng: 80.2120 },
  'default':               { lat: 13.0827, lng: 80.2707 },
};

function getCoords(destination, coordsObj) {
  if (coordsObj && coordsObj.lat && coordsObj.lng) return coordsObj;
  if (coordsObj && Array.isArray(coordsObj) && coordsObj.length === 2) {
    return { lat: coordsObj[0], lng: coordsObj[1] };
  }
  const key = (destination || '').toLowerCase().trim();
  for (const [k, v] of Object.entries(CHENNAI_DEFAULTS)) {
    if (key.includes(k)) return v;
  }
  return CHENNAI_DEFAULTS.default;
}

// Fetch OSRM route (free, no key needed)
async function fetchOsrmRoute(from, to, profile = 'driving') {
  try {
    const url = `https://router.project-osrm.org/route/v1/${profile}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.routes && data.routes[0]) {
      return data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    }
  } catch {
    return null;
  }
  return null;
}

// Recenter map helper
function MapRecenter({ center, zoom, points }) {
  const map = useMap();
  const pointsKey = points.map(([lat, lng]) => `${lat},${lng}`).join(';');

  useEffect(() => {
    if (points.length > 1) {
      map.fitBounds(points, { padding: [36, 36], maxZoom: zoom || 15, animate: true });
    } else if (center) {
      map.setView(center, zoom || 15, { animate: true });
    }
  }, [pointsKey, center[0], center[1], zoom, map]);
  return null;
}

export function ParkAILightMap({
  destination = 'Marina Beach',
  searchResults,
  selectedLot,
  onSelectLot,
  onNavigate,
}) {
  const navigate = useNavigate();

  const handleSelectLotAction = (rec) => {
    if (onSelectLot) {
      onSelectLot(rec);
    } else {
      navigate(`/parking-details/${rec.lot_id}`);
    }
  };

  const recs = searchResults?.recommendations || [];
  const isDestFull = Boolean(searchResults?.is_destination_parking_full);

  // Resolve destination coords
  const destCoords = getCoords(destination, searchResults?.destination_coords);
  const srcCoords  = getCoords('current', searchResults?.source_coords) || {
    lat: destCoords.lat + 0.012,
    lng: destCoords.lng - 0.015,
  };

  // Recommend top lot
  const isAvailable = (lot) => !lot.is_full && Number(lot.predicted_free_slots) > 0;
  const isIoTVerified = (lot) =>
    lot?.verification_status === 'verified_camera' || lot?.verification_label?.includes('Live YOLO');
  const recommendedRec =
    (searchResults?.recommended_lot_id && recs.find(
      (lot) => lot.lot_id === searchResults.recommended_lot_id && isAvailable(lot)
    )) ||
    recs.find(isAvailable);
  const topRec =
    (selectedLot?.id && recs.find((lot) => lot.lot_id === selectedLot.id)) ||
    recommendedRec;

  const [driveRoute, setDriveRoute] = useState(null);
  const [walkRoute, setWalkRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState(false);
  const mapCenter = [destCoords.lat, destCoords.lng];

  // Build routes when topRec or destination changes
  useEffect(() => {
    if (!topRec) {
      setDriveRoute(null);
      setWalkRoute(null);
      setRouteLoading(false);
      setRouteError(false);
      return;
    }
    setRouteLoading(true);
    setRouteError(false);

    const lotCoords = getCoords(topRec.name, topRec.coords);

    Promise.all([
      fetchOsrmRoute(srcCoords, lotCoords, 'driving'),
      fetchOsrmRoute(lotCoords, destCoords, 'foot'),
    ]).then(([drive, walk]) => {
      setDriveRoute(drive);
      setWalkRoute(walk);
      if (!drive && !walk) setRouteError(true);
    }).finally(() => setRouteLoading(false));
  }, [topRec?.lot_id, destination]);

  const walkDist  = topRec?.walking_distance_meters ?? '—';
  const walkMins  = topRec?.walking_time_minutes ?? '—';
  const driveMins = topRec?.travel_time_minutes ?? '—';
  const mapPoints = [
    [srcCoords.lat, srcCoords.lng],
    [destCoords.lat, destCoords.lng],
    ...recs.map((rec) => {
      const coords = getCoords(rec.name, rec.coords);
      return [coords.lat, coords.lng];
    }),
  ];

  return (
    <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgba(37,99,235,0.08)] border border-blue-50 overflow-hidden">
      {/* Map Header */}
      <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
            <MapPin className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">Parking Map</p>
            <p className="text-[11px] text-slate-400">{destination}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {routeLoading && (
            <span className="text-[11px] text-blue-600 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin" /> Building route…
            </span>
          )}
          {routeError && (
            <span className="text-[11px] text-amber-600 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Route unavailable
            </span>
          )}
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 " />
            {searchResults?._usingFallback ? 'Demo' : 'Planner'}
          </span>
        </div>
      </div>

      {/* Leaflet Map */}
      <div className="relative" style={{ height: '420px' }}>
        <MapContainer
          center={mapCenter}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={false}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapRecenter center={mapCenter} zoom={15} points={mapPoints} />

          {/* Current location marker */}
          <Marker position={[srcCoords.lat, srcCoords.lng]} icon={ICONS.current}>
            <Popup>
              <div className="text-center">
                <p className="font-bold text-blue-700 text-sm">📍 Your Location</p>
                <p className="text-xs text-slate-500">Current position</p>
              </div>
            </Popup>
          </Marker>

          {/* Destination marker */}
          <Marker position={[destCoords.lat, destCoords.lng]} icon={ICONS.dest}>
            <Popup>
              <div className="text-center">
                <p className="font-bold text-amber-700 text-sm">📌 {destination}</p>
                {isDestFull && (
                  <p className="text-xs font-bold text-rose-600 mt-1">⚠️ Destination Lot FULL</p>
                )}
              </div>
            </Popup>
          </Marker>

          {/* All recommendation markers */}
          {recs.map((rec) => {
            const coords = getCoords(rec.name, rec.coords);
            const isAI = rec.lot_id === searchResults?.recommended_lot_id || rec.badge?.includes('AI');
            const isFull = rec.is_full || rec.predicted_free_slots === 0;
            const isClosest = rec.lot_id === searchResults?.closest_lot_id;
            const icon = isClosest && isFull ? ICONS.full : isAI ? ICONS.ai : isFull ? ICONS.full : ICONS.avail;
            return (
              <Marker
                key={rec.lot_id}
                position={[coords.lat, coords.lng]}
                icon={icon}
              >
                <Popup>
                  <div className="min-w-[190px]">
                    <p className="font-bold text-slate-900 text-sm">{rec.name}</p>
                    <p className="text-xs text-slate-500">{rec.location}</p>
                    <div className="mt-2 space-y-1">
                      <p className={`text-xs font-bold ${isFull ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {isFull
                          ? '🔴 Predicted full at arrival'
                          : `🟢 ${rec.predicted_free_slots} predicted free at arrival`}
                      </p>
                      <p className="text-xs text-slate-600">
                        🚶 {rec.walking_distance_meters || Math.round(rec.distance_km * 1000)} m walk ({rec.walking_time_minutes || Math.max(1, Math.round(rec.distance_km * 12))} min)
                      </p>
                      <p className="text-xs text-blue-700 font-semibold">₹{rec.hourly_rate}/hr</p>
                    </div>
                    {!isFull && (
                      <PopupButton
                        onClick={() => handleSelectLotAction(rec)}
                        className="mt-2.5 w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <span>Select This Lot →</span>
                      </PopupButton>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Driving route: solid blue */}
          {driveRoute && driveRoute.length > 1 && (
            <Polyline
              positions={driveRoute}
              color="#2563eb"
              weight={4}
              opacity={0.85}
              dashArray={null}
            />
          )}

          {/* Walking route: dashed green */}
          {walkRoute && walkRoute.length > 1 && (
            <Polyline
              positions={walkRoute}
              color="#16a34a"
              weight={3}
              opacity={0.8}
              dashArray="8 6"
            />
          )}
        </MapContainer>
      </div>

      {/* Route Legend */}
      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-1.5 bg-blue-600 rounded-full" />
          <span className="text-slate-600 font-medium flex items-center gap-1">
            <Car className="w-3 h-3" /> Drive to parking
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-0 border-t-2 border-dashed border-emerald-600" />
          <span className="text-slate-600 font-medium flex items-center gap-1">
            <Footprints className="w-3 h-3" /> Walk to destination
          </span>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {driveMins !== '—' && (
            <span className="bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-full border border-blue-100">
              🚗 {driveMins} min drive
            </span>
          )}
          {walkMins !== '—' && (
            <span className="bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full border border-emerald-100">
              🚶 {walkMins} min walk
            </span>
          )}
        </div>
      </div>

      {/* Rerouted AI banner */}
      {topRec && (
        <div className="mx-5 mb-4 mt-1 bg-blue-600 text-white rounded-2xl px-4 py-3 flex items-center gap-3 shadow-md shadow-blue-500/20">
          <Sparkles className="w-5 h-5 shrink-0 text-blue-200" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold leading-tight">
              {isDestFull
                ? `Destination parking is full — AI recommends ${recommendedRec?.name || topRec.name}`
                : isIoTVerified(topRec)
                  ? `Planner predicts ${topRec.predicted_free_slots} open slots at ${topRec.name} using camera-backed data`
                  : `Availability forecast shows ${topRec.predicted_free_slots} open slots at ${topRec.name}`}
            </p>
            <p className="text-[11px] text-blue-200 mt-0.5">
              {isDestFull
                ? `Route selected: ${topRec.name} · Walk ${walkDist} m (~${walkMins} min) to ${destination}`
                : `Direct parking at ${topRec.name} · Drive straight to entrance`}
            </p>
          </div>
          <button
            onClick={onNavigate}
            className="shrink-0 bg-white text-blue-700 font-bold text-xs px-3 py-1.5 rounded-xl hover:bg-blue-50 transition flex items-center gap-1"
          >
            <Navigation className="w-3.5 h-3.5" />
            Navigate
          </button>
        </div>
      )}
      {searchResults && !topRec && (
        <div className="mx-5 mb-4 mt-1 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {recs.length > 0
            ? 'No parking slots are currently available. Nearby full lots remain visible on the map.'
            : 'No parking facilities with slot data were found. The map remains available for this destination.'}
        </div>
      )}

      {/* Map marker legend */}
      <div className="px-5 pb-4 flex flex-wrap gap-3 text-[11px] font-semibold">
        <span className="flex items-center gap-1 text-blue-700">📍 You</span>
        <span className="flex items-center gap-1 text-amber-600">📌 Destination</span>
        <span className="flex items-center gap-1 text-rose-600">🔴 Full Lot</span>
        <span className="flex items-center gap-1 text-blue-700">⭐ AI Pick</span>
        <span className="flex items-center gap-1 text-emerald-700">🟢 Available</span>
      </div>
    </div>
  );
}
