import { useState, useEffect, useRef, useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
// Convert http:// to ws:// and https:// to wss://
const WS_BASE = API_BASE.replace(/^http/, 'ws');

export function useWebSocket(lotId, onMessageCallback) {
  const [status, setStatus] = useState('disconnected'); // 'connected' | 'reconnecting' | 'disconnected'
  const [lastMessage, setLastMessage] = useState(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const isUnmountedRef = useRef(false);

  const connect = useCallback(() => {
    if (isUnmountedRef.current) return;

    // Clean up previous socket if any
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    const url = lotId ? `${WS_BASE}/ws/slots?lot_id=${lotId}` : `${WS_BASE}/ws/slots`;

    try {
      setStatus('reconnecting');
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (isUnmountedRef.current) return;
        setStatus('connected');
        setReconnectAttempts(0);
      };

      ws.onmessage = (event) => {
        if (isUnmountedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
          if (onMessageCallback) {
            onMessageCallback(data);
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      ws.onerror = () => {
        if (isUnmountedRef.current) return;
        setStatus('reconnecting');
      };

      ws.onclose = () => {
        if (isUnmountedRef.current) return;
        setStatus('reconnecting');
        wsRef.current = null;

        // Exponential backoff: min 1s, max 16s
        setReconnectAttempts((prev) => {
          const nextAttempt = prev + 1;
          const delay = Math.min(1000 * Math.pow(2, prev), 16000);
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
          return nextAttempt;
        });
      };
    } catch (err) {
      console.error('WebSocket connection error:', err);
      setStatus('reconnecting');
    }
  }, [lotId, onMessageCallback]);

  useEffect(() => {
    isUnmountedRef.current = false;
    connect();

    return () => {
      isUnmountedRef.current = true;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  return {
    status,
    isConnected: status === 'connected',
    isReconnecting: status === 'reconnecting',
    lastMessage,
  };
}
