import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';

const COLLAPSE_KEY = 'gs.sidebar.collapsed';
const NARROW = '(max-width: 820px)';
const REDUCED = '(prefers-reduced-motion: reduce)';

const matches = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches;

export function useSidebarChrome() {
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [narrow, setNarrow] = useState<boolean>(() => matches(NARROW));
  const portalRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const lastAnimated = useRef(collapsed);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
    }
  }, [collapsed]);

  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const onChange = () => {
      setNarrow(mq.matches);
      if (!mq.matches) setDrawerOpen(false);
      setMoreOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const aside = asideRef.current;
    const portal = portalRef.current;
    if (!aside || !portal) return;
    if (lastAnimated.current === collapsed) return;
    lastAnimated.current = collapsed;
    if (matches(NARROW)) return;

    const textEls = aside.querySelectorAll('.side-brand-copy, .side-label, .side-group-label, .side-top, .side-user-id');
    if (matches(REDUCED)) {
      gsap.set(portal, { '--sidebar-w': collapsed ? '68px' : '255px' });
      gsap.set(aside, { clearProps: 'width,minWidth,maxWidth,paddingLeft,paddingRight' });
      gsap.set(textEls, { clearProps: 'opacity,x' });
      return;
    }

    if (collapsed) {
      gsap.to(textEls, { opacity: 0, x: -8, duration: 0.15, ease: 'power1.in', overwrite: 'auto' });
      gsap.to(portal, { '--sidebar-w': '68px', duration: 0.28, ease: 'power2.out' });
      gsap.to(aside, { width: 68, minWidth: 68, maxWidth: 68, paddingLeft: '0.35rem', paddingRight: '0.35rem', duration: 0.28, ease: 'power2.out' });
    } else {
      gsap.to(portal, { '--sidebar-w': '255px', duration: 0.32, ease: 'power2.out' });
      gsap.to(aside, {
        width: 255,
        minWidth: 255,
        maxWidth: 255,
        paddingLeft: '0.75rem',
        paddingRight: '0.75rem',
        duration: 0.32,
        ease: 'power2.out',
        onComplete: () => {
          gsap.fromTo(textEls, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.2, stagger: 0.015, ease: 'power1.out', overwrite: 'auto' });
        },
      });
    }
  }, [collapsed]);

  useEffect(() => {
    setDrawerOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setDrawerOpen(false);
      setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const lock = drawerOpen || moreOpen;
    document.body.style.overflow = lock ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen, moreOpen]);

  const toggleSidebar = () => {
    if (matches(NARROW)) setDrawerOpen((o) => !o);
    else setCollapsed((c) => !c);
  };

  return {
    moreOpen,
    setMoreOpen,
    collapsed: collapsed && !narrow,
    narrow,
    drawerOpen,
    setDrawerOpen,
    portalRef,
    asideRef,
    toggleSidebar,
  };
}
