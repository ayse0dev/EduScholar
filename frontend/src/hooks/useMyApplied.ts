import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getMyApplications } from '../api/applications';

type Row = { status?: string; program_id?: string | null; job_id?: number | string | null };

export function useMyApplied(type: 'Bursary' | 'Work-Study') {
  const { user } = useAuth();
  const isStudent = user?.role === 'student';
  const [applied, setApplied] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isStudent) return;
    let alive = true;
    getMyApplications({ type })
      .then((res) => {
        if (!alive) return;
        const map: Record<string, string> = {};
        ((Array.isArray(res.data) ? res.data : []) as Row[]).forEach((a) => {
          const status = String(a.status || '');
          if (['rejected', 'cancelled'].includes(status.toLowerCase())) return;
          const key = type === 'Bursary' ? String(a.program_id || '').replace(/^bursary-/, '') : a.job_id != null ? String(a.job_id) : '';
          if (key) map[key] = status || 'Under Review';
        });
        setApplied(map);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [isStudent, type]);

  const markApplied = useCallback((id: string) => setApplied((prev) => ({ ...prev, [id]: 'Pending' })), []);

  return { applied: isStudent ? applied : {}, markApplied };
}
