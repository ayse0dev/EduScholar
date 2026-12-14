import { useEffect, useRef, useState } from 'react';

export function useDashData<T>(load: () => Promise<{ data: T }>, label: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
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
  }, [label]);

  return { data, failed };
}
