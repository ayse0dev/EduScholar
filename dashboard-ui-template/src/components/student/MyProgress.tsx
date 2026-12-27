import { useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { getMyApplications } from '../../api/applications';
import { ApplicationProgressTracker } from './ApplicationProgressTracker';
import { CampusAidStatus } from './CampusAidStatus';

type Kinds = { scholarship: boolean; other: boolean };

export function MyProgress() {
  const [kinds, setKinds] = useState<Kinds | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      getMyApplications()
        .then((res) => {
          const types = (Array.isArray(res.data) ? res.data : []).map((a) => String(a.type || 'Scholarship').toLowerCase());
          return {
            scholarship: types.some((t) => t === 'scholarship' || t === 'renewal'),
            other: types.some((t) => t === 'bursary' || t === 'work-study'),
          };
        })
        .catch(() => ({ scholarship: true, other: true }))
        .then((next) => {
          if (alive) setKinds(next);
        });
    load();
    window.addEventListener('focus', load);
    return () => {
      alive = false;
      window.removeEventListener('focus', load);
    };
  }, []);

  return (
    <section id="my-progress" aria-labelledby="progress-title" className="space-y-4 scroll-mt-6">
      <div>
        <h2 id="progress-title" className="m-0 font-heading font-bold text-lg text-[var(--heading)]">
          My application progress
        </h2>
        <p className="m-0 mt-0.5 text-sm text-[var(--ink-soft)]">Where each of your applications stands.</p>
      </div>

      {kinds === null && <div className="h-40 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] animate-pulse" aria-busy="true" />}

      {kinds && !kinds.scholarship && !kinds.other && (
        <div className="flex items-center gap-4 rounded-[var(--gs-radius)] border border-dashed border-[var(--line)] bg-[var(--surface)] p-5">
          <span className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="m-0 text-sm text-[var(--ink-soft)]">You have no applications yet. Once you apply for a scholarship, bursary or work-study job, its progress shows here.</p>
        </div>
      )}

      {kinds?.scholarship && <ApplicationProgressTracker />}
      {kinds?.other && <CampusAidStatus />}
    </section>
  );
}
