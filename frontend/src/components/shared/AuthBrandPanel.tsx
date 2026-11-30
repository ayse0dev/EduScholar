import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const SEAL_URL = '/logo-system.webp';

/**
 * The navy identity panel of the split-screen auth shell (GOVSERVE layouts/AuthShell.tsx: `.auth-aside`).
 * Shared by sign-in, registration and email verification. The seal sits as a watermark, the headline and
 * lead enter with a short GSAP rise (skipped when the user prefers reduced motion).
 */
export function AuthBrandPanel() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.auth-seal', { opacity: 0, scale: 0.94 }, { opacity: 0.24, scale: 1, duration: 0.9, ease: 'power2.out' });
      gsap.fromTo(
        '.auth-aside-body > *, .auth-kicker, .auth-footnote',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.55, stagger: 0.08, ease: 'power2.out', delay: 0.1 }
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <aside ref={ref} className="auth-aside" style={{ position: 'relative', zIndex: 1 }}>
      <img className="auth-seal" src={SEAL_URL} alt="" aria-hidden="true" />
      <span className="auth-kicker">GOVSERVE · Quezon City</span>
      <div className="auth-aside-body">
        <h2>
          Education &amp;
          <br />
          Scholarship Management
        </h2>
        <p>
          One place for Quezon City students to find and apply for scholarships, bursaries and work-study, and for
          the city to review, award and pay them out.
        </p>
      </div>
      <span className="auth-footnote">Republic of the Philippines · Local Government Unit</span>
    </aside>
  );
}
