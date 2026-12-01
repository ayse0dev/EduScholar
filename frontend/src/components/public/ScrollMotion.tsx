import { useEffect, useRef } from 'react';

const TEXT_BLOCKS = new Set(['H1', 'H2', 'H3', 'P', 'UL', 'OL', 'FIGURE', 'IMG', 'TABLE', 'BLOCKQUOTE']);
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CANVAS', 'svg', 'NOSCRIPT', 'TEMPLATE']);
const DISTANCE = 32;
const DURATION = 620;
const STAGGER = 70;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

function hasPaint(style: CSSStyleDeclaration) {
  const bg = style.backgroundColor;
  const opaqueBg = bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg);
  return opaqueBg || style.backgroundImage !== 'none';
}

function isCard(el: HTMLElement, style: CSSStyleDeclaration) {
  const r = el.getBoundingClientRect();
  if (r.width < 120 || r.height < 48 || r.height > window.innerHeight * 0.9) return false;
  const framed = parseFloat(style.borderTopWidth) > 0 || style.boxShadow !== 'none';
  return framed && hasPaint(style);
}

function collect(node: Element, tracked: WeakSet<Element>, out: HTMLElement[]) {
  for (const child of Array.from(node.children)) {
    if (!(child instanceof HTMLElement) || SKIP_TAGS.has(child.tagName)) continue;
    if (child.matches('.site-header, .skip-link, .gs-scroll-progress, [data-scroll-skip]')) continue;
    if (tracked.has(child)) continue;
    const style = getComputedStyle(child);
    if (style.display === 'none' || style.position === 'fixed' || style.position === 'absolute') continue;
    if (isCard(child, style) || (TEXT_BLOCKS.has(child.tagName) && child.offsetHeight > 0)) {
      tracked.add(child);
      out.push(child);
    } else {
      collect(child, tracked, out);
    }
  }
}

export function ScrollMotion() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const root = (bar.closest('[data-scroll-root], .gs-particle-page') as HTMLElement | null) ?? document.body;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frame = 0;
    const paintProgress = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${p})`;
      bar.style.opacity = max > 40 ? '1' : '0';
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paintProgress);
    };
    paintProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    if (reduced) {
      return () => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        if (frame) cancelAnimationFrame(frame);
      };
    }

    const tracked = new WeakSet<Element>();
    const io = new IntersectionObserver((entries) => {
      let i = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        const offset = entry.boundingClientRect.top < 0 ? -DISTANCE : DISTANCE;
        el.getAnimations().forEach((a) => {
          if (a.id === 'gs-scroll') a.cancel();
        });
        const anim = el.animate(
          [
            { opacity: 0, translate: `0 ${offset}px`, scale: '0.985' },
            { opacity: 1, translate: '0 0', scale: '1' },
          ],
          { duration: DURATION, easing: EASING, delay: Math.min(i, 6) * STAGGER, fill: 'backwards' }
        );
        anim.id = 'gs-scroll';
        i += 1;
      }
    });

    const scan = () => {
      const found: HTMLElement[] = [];
      collect(root, tracked, found);
      found.forEach((el) => io.observe(el));
    };
    scan();

    let pending = 0;
    const mo = new MutationObserver(() => {
      if (pending) return;
      pending = window.setTimeout(() => {
        pending = 0;
        scan();
      }, 150);
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
      if (pending) clearTimeout(pending);
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  return <div ref={barRef} className="gs-scroll-progress" aria-hidden="true" />;
}

export default ScrollMotion;
