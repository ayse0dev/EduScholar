import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Magnetic wrapper (GOVSERVE components/ui/anim `Magnetic`): the child leans a few pixels toward the pointer
 * and springs back on leave. Pointer devices only; off for reduced motion.
 */
export function Magnetic({ children, strength = 0.25 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.45)' });
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      gsap.killTweensOf(el);
    };
  }, [strength]);

  return (
    <span ref={ref} style={{ display: 'inline-flex', willChange: 'transform' }}>
      {children}
    </span>
  );
}

/**
 * Rotating headline word (GOVSERVE `.rotating-text`): the word slides up and out, the next slides in.
 * With reduced motion the first word simply stays.
 */
export function RotatingText({ words, interval = 2400 }: { words: string[]; interval?: number }) {
  const [index, setIndex] = useState(0);
  const innerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (words.length < 2 || prefersReducedMotion()) return;
    const id = window.setInterval(() => {
      const el = innerRef.current;
      if (!el) return;
      gsap.to(el, {
        yPercent: -100,
        opacity: 0,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
          setIndex((i) => (i + 1) % words.length);
          gsap.fromTo(el, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.42, ease: 'power3.out' });
        },
      });
    }, interval);
    return () => window.clearInterval(id);
  }, [words.length, interval]);

  return (
    <span className="rotating-text" aria-live="off">
      <span ref={innerRef} className="rotating-text-inner">
        {words[index]}
      </span>
    </span>
  );
}

/**
 * Count-up for a stat such as "50,000+" or "₱160,000": the number climbs from zero the first time it scrolls
 * into view; prefix and suffix are kept. Non-numeric values (and reduced motion) render as-is.
 */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const match = /^([^\d]*)([\d,]+)(.*)$/.exec(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || !match || prefersReducedMotion()) return;
    const [, prefix, digits, suffix] = match;
    const target = Number(digits.replace(/,/g, ''));
    if (!Number.isFinite(target)) return;
    const counter = { n: 0 };
    const fmt = (n: number) => `${prefix}${Math.round(n).toLocaleString('en-US')}${suffix}`;
    el.textContent = fmt(0);
    let tween: gsap.core.Tween | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        tween = gsap.to(counter, {
          n: target,
          duration: 1.4,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = fmt(counter.n);
          },
        });
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      tween?.kill();
      el.textContent = value;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span ref={ref}>{value}</span>;
}
