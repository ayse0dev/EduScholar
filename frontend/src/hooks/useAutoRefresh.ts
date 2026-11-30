import { useEffect, useRef } from 'react';
import { useWebSocket } from '../context/WebSocketContext';

interface AutoRefreshOptions {
  tableNames?: string[];
  intervalMs?: number;
  enableWindowFocus?: boolean;
}

export function useAutoRefresh(
  refreshFn: () => void | Promise<void>,
  options: AutoRefreshOptions = {}
) {
  const { tableNames = [], intervalMs = 8000, enableWindowFocus = true } = options;
  const { subscribeToTable } = useWebSocket();
  const refreshRef = useRef(refreshFn);

  useEffect(() => {
    refreshRef.current = refreshFn;
  }, [refreshFn]);

  useEffect(() => {
    if (!tableNames.length) return;

    const unsubscribers = tableNames.map((table) =>
      subscribeToTable(table, () => {
        refreshRef.current();
      })
    );

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [tableNames, subscribeToTable]);

  useEffect(() => {
    if (intervalMs <= 0) return;

    const interval = setInterval(() => {
      refreshRef.current();
    }, intervalMs);

    return () => clearInterval(interval);
  }, [intervalMs]);

  useEffect(() => {
    if (!enableWindowFocus) return;

    const handleFocus = () => {
      refreshRef.current();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        refreshRef.current();
      }
    });

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [enableWindowFocus]);
}
