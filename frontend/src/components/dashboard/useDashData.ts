import { useCallback, useEffect, useRef, useState } from 'react';

export function useDashData<T>(load: () => Promise<{ data: T }>, label: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(load);

  useEffect(() => {
    let alive = true;
    const run = () =>
      loadRef.current()
        .then((res) => {
          if (!alive) return;
          setData(res.data);
          setFailed(false);
        })
        .catch((err) => {
          console.warn(`[${label}] could not load dashboard numbers`, err?.message);
          if (alive) setFailed(true);
        });
    run();
    const id = window.setInterval(run, 60000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [label, attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { data, failed, retry };
}
