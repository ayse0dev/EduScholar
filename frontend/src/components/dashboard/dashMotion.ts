import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { formatNum, type NumKind } from './dashHelpers';

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function onEachEntry(el: Element, run: () => void, threshold = 0.35) {
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) run();
    },
    { threshold }
  );
  io.observe(el);
  return () => io.disconnect();
}

export function useCountUp(value: number, delay = 0, kind: NumKind = 'number') {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = (n: number) => {
      el.textContent = formatNum(n, kind);
    };
    show(value);
    if (reducedMotion() || value === 0) return;
    let tween: gsap.core.Tween | null = null;
    const stop = onEachEntry(el, () => {
      tween?.kill();
      const counter = { n: 0 };
      show(0);
      tween = gsap.to(counter, { n: value, duration: 1.1, delay, ease: 'power2.out', onUpdate: () => show(counter.n) });
    });
    return () => {
      stop();
      tween?.kill();
      show(value);
    };
  }, [value, delay, kind]);
  return ref;
}

export function useGrowBars<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || reducedMotion()) return;
    let tween: gsap.core.Tween | null = null;
    const stop = onEachEntry(root, () => {
      tween?.kill();
      tween = gsap.fromTo(
        root.querySelectorAll('.ad-bar'),
        { scaleY: 0 },
        { scaleY: 1, duration: 0.7, stagger: 0.06, delay: 0.15, ease: 'power3.out', clearProps: 'transform' }
      );
    }, 0.4);
    return () => {
      stop();
      tween?.kill();
    };
  }, [key]);
  return ref;
}
