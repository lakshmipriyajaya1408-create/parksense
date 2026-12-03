import { useState, useEffect, useCallback } from 'react';
import { parkingApi } from '../api/parkingApi';
import { useWebSocket } from './useWebSocket';
import { parseApiError } from '../utils/errors';

export function useParkingSlots(lotId) {
  const [slots, setSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [events, setEvents] = useState([]);

  // Fetch initial slots
  const fetchSlots = useCallback(async () => {
    if (!lotId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await parkingApi.getLotSlots(lotId);
      setSlots(data);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setIsLoading(false);
    }
  }, [lotId]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  // Handle incoming WebSocket messages without re-fetching
  const handleWsMessage = useCallback(
    (data) => {
      if (data.type === 'slots' && (data.lot_id === Number(lotId) || !data.lot_id)) {
        if (data.slots) {
          setSlots(data.slots);
        }
        if (data.events && data.events.length > 0) {
          setEvents((prev) => [...data.events, ...prev].slice(0, 50));
        }
      }
    },
    [lotId]
  );

  const { status: wsStatus, isConnected } = useWebSocket(lotId, handleWsMessage);

  return {
    slots,
    setSlots,
    isLoading,
    error,
    wsStatus,
    isConnected,
    events,
    refetch: fetchSlots,
  };
}
