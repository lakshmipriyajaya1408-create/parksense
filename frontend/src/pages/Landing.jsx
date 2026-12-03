import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Car, 
  Cpu, 
  Scan, 
  TrendingUp, 
  ShieldCheck, 
  Radio, 
  ArrowRight, 
  DollarSign, 
  CheckCircle, 
  Sparkles,
  ArrowRightLeft
} from 'lucide-react';

export function Landing() {
  const steps = [
    { title: 'YOLO Detection', desc: 'Real-time OpenCV & YOLO model detects vacant and occupied bays', icon: Scan },
    { title: 'Real-Time Occupancy', desc: 'Instant WebSocket broadcast of slot status changes to all clients', icon: Radio },
    { title: 'AI Prediction', desc: 'Forecasting algorithms predict hourly slot availability and peak demand', icon: Cpu },
    { title: 'Dynamic Pricing', desc: 'Demand-based hourly rate adjustments reflecting parking congestion', icon: DollarSign },
    { title: 'Smart Booking', desc: 'Pre-reserve guaranteed parking slots with conflict-free scheduling', icon: Car },
    { title: 'Auto Reassignment', desc: 'Automatic car detection safely moves reservations if a slot is blocked', icon: ArrowRightLeft },
  ];

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-blue-600/15 via-blue-600/10 to-transparent blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-emerald-600/10 blur-[120px] pointer-events-none rounded-full" />

      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-4 pt-16 pb-20 text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-950/60 border border-blue-800/60 text-blue-400 text-xs font-mono mb-6 shadow-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Computer Vision & Machine Learning Parking Intelligence</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-tight">
          PARKSENSE <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-300 to-blue-500">AI</span>
        </h1>
        <p className="mt-3 text-lg sm:text-xl font-mono text-blue-300/90 tracking-widest uppercase">
          AI-POWERED SMART PARKING
        </p>
        <p className="mt-2 text-slate-400 text-sm sm:text-base font-mono">
          Detect. Predict. Reserve. Park.
        </p>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/parking"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-slate-950 font-bold text-sm uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 transition"
          >
            <span>Find Parking</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/admin"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl glass-panel hover:bg-slate-900/80 text-slate-200 border border-slate-700/80 text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Admin Portal</span>
          </Link>
        </div>

        {/* Process Flow Diagram */}
        <div className="mt-16 pt-10 border-t border-slate-800/80">
          <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-8">
            ParkSense End-to-End Autonomous Pipeline
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="glass-panel rounded-2xl p-5 border border-slate-800 hover:border-blue-500/40 transition duration-300 group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 group-hover:border-blue-500/40 flex items-center justify-center text-blue-400 transition">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-mono text-slate-600 font-bold">0{idx + 1}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white group-hover:text-blue-300 transition">
                    {step.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live System Capabilities Grid */}
        <div className="mt-16 glass-panel rounded-3xl p-8 border border-blue-500/30 text-left">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div>
              <span className="text-[11px] font-mono text-blue-400 uppercase tracking-widest">
                Production-Ready AI Backbone
              </span>
              <h2 className="text-2xl font-bold text-white mt-1">
                Connected directly to Python FastAPI & YOLO Engine
              </h2>
            </div>
            <div className="flex items-center gap-2 self-start md:self-auto">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm " />
              <span className="text-xs font-mono text-emerald-400 font-bold">LIVE SYSTEM ONLINE</span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-mono text-slate-300">
            <div className="space-y-2 p-4 rounded-xl bg-slate-900/50 border border-slate-800">
              <div className="text-blue-400 font-bold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" /> Computer Vision
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                YOLO coordinates [x1, y1, x2, y2] delineate physical parking bays directly from camera feeds.
              </p>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-slate-900/50 border border-slate-800">
              <div className="text-blue-400 font-bold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" /> Live WebSockets
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Slot vacancies and occupied events push instantly to browsers without polling.
              </p>
            </div>

            <div className="space-y-2 p-4 rounded-xl bg-slate-900/50 border border-slate-800">
              <div className="text-blue-400 font-bold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" /> Dynamic Pricing
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Hourly multipliers calculate fair, congestion-based pricing from historical occupancy logs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
