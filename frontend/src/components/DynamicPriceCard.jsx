import React, { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, Clock, AlertCircle, Info } from 'lucide-react';
import { predictionApi } from '../api/predictionApi';
import { parseApiError } from '../utils/errors';

export function DynamicPriceCard({ slotId, startTime, endTime, basePrice = 20 }) {
  const [quote, setQuote] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    async function fetchQuote() {
      if (!slotId || !startTime || !endTime) {
        setQuote(null);
        return;
      }

      // Check date validity
      const start = new Date(startTime);
      const end = new Date(endTime);
      if (end <= start) return;

      setIsLoading(true);
      setError(null);

      try {
        const data = await predictionApi.getQuote(slotId, start.toISOString(), end.toISOString());
        if (!isCancelled) {
          setQuote(data);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(parseApiError(err));
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchQuote();

    return () => {
      isCancelled = true;
    };
  }, [slotId, startTime, endTime]);

  if (!slotId || !startTime || !endTime) {
    return (
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500 font-mono">
        Select slot and booking window to view AI price quote.
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5 border border-blue-200">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white">
            <DollarSign className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">
            AI Price Estimate
          </span>
        </div>
        <span className="text-[10px] text-white font-semibold bg-blue-600 px-2 py-0.5 rounded border border-blue-700">
          Dynamic Demand Pricing
        </span>
      </div>

      {isLoading ? (
        <div className="py-6 text-center text-xs text-slate-600 font-mono ">
          Calculating dynamic quote with AI...
        </div>
      ) : error ? (
        <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      ) : quote ? (
        <div className="mt-4 space-y-3 font-mono">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 text-[10px] block">BASE RATE</span>
              <span className="text-slate-800 font-semibold">₹{basePrice}/hour</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 text-[10px] block">TOTAL HOURS</span>
              <span className="text-slate-800 font-semibold">{quote.hours?.length || 1} hrs</span>
            </div>
          </div>

          {/* Hour by hour breakdown */}
          {quote.hours && quote.hours.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-1.5 max-h-36 overflow-y-auto">
              <div className="flex justify-between text-[10px] text-slate-500 pb-1 border-b border-slate-200">
                <span>Hour Window</span>
                <span>Demand Mult.</span>
                <span>Pred. Occ.</span>
              </div>
              {quote.hours.map((h, i) => (
                <div key={i} className="flex justify-between items-center text-slate-700">
                  <span className="text-slate-600">
                    {new Date(h.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={h.multiplier > 1.0 ? 'text-amber-700 font-bold' : 'text-emerald-700'}>
                    {h.multiplier}x
                  </span>
                  <span className="text-slate-600">
                    {h.predicted_occupancy !== null ? `${(h.predicted_occupancy * 100).toFixed(0)}%` : 'Flat'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Final price quote */}
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-emerald-700 uppercase tracking-wider block font-bold">
                Estimated Total
              </span>
              <span className="text-xs text-slate-600">Calculated by Backend</span>
            </div>
            <span className="text-2xl font-bold text-emerald-700 font-mono">
              ₹{quote.price.toFixed(2)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
