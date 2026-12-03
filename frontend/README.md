# ParkSense AI — Production React + Vite Frontend

Connected to the FastAPI backend and YOLO computer vision pipeline.

## Features

- **Authentication & Role-Based Routing**: OAuth2 form login (`/auth/login`) with role dispatching between Driver Dashboard (`/dashboard`) and Admin Command Center (`/admin`).
- **Interactive Parking Visualizer**: 
  - Dynamic 2D top-down bay grid mapped directly from real backend coordinates (`box: [x1, y1, x2, y2]`).
  - Real-time color indicators: Green (Available), Red (Occupied / YOLO detected), Yellow (Reserved), Gray (Unknown).
  - Canvas overlay mode rendering bounding boxes over uploaded parking lot camera images.
- **Real-Time WebSocket Synchronization**:
  - Live status pills (`● LIVE` vs `○ RECONNECTING` with exponential backoff).
  - Instant UI updates from backend camera events without polling.
- **Smart Driver Desk**:
  - Pre-reservation scheduling with client validations (start < end, window not in past, max 24h).
  - Live AI pricing quote calculation (`GET /predict/quote`) with demand multipliers.
  - Digital parking pass with check-in confirmation (`POST /bookings/{id}/arrive`).
  - Real-time autonomous slot reassignment alerts and overstay warnings.
- **Admin AI Command Center**:
  - **YOLO Studio**: Upload camera frames to trigger backend YOLO inference (`POST /detect`).
  - **AI Lot Provisioning**: Upload reference parking lot images to automatically extract bay coordinates and generate new parking lots (`POST /lots/from-image`).
  - **Model Training**: Synthetic history generator (`POST /admin/simulate-history`) with explicit synthetic data flagging, plus one-click ML model fitting (`POST /admin/train-prediction`).
  - **Facility Telemetry & Analytics**: Recharts visualizations for 24-hour occupancy heatmaps, daily booking counts, revenue distributions, and slot status breakdowns.
  - **Live Alert Feed**: Overstays, auto-reassignments, and no-show risks.

---

## Getting Started

### 1. Environment Configuration
Ensure `.env` in `frontend/` contains:
```env
VITE_API_URL=http://localhost:8000
```

### 2. Start the Frontend Development Server
```bash
cd frontend
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

### 3. Production Build
```bash
cd frontend
npm run build
```
Built static files are placed in `frontend/dist`. When starting the FastAPI backend, the built frontend is also accessible at:
[http://localhost:8000/app/](http://localhost:8000/app/)

---

## Seed Accounts

- **Admin Account**:
  - Email: `admin@parksense.com`
  - Password: `admin123`
  - Portal: [http://localhost:5173/admin](http://localhost:5173/admin)
- **Driver Account**:
  - Email: `lakshmi@gmail.com`
  - Password: `user123` (or register a new user at `/register`)
  - Portal: [http://localhost:5173/dashboard](http://localhost:5173/dashboard)
