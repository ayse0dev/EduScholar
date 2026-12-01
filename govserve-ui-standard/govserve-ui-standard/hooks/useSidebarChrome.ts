import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";

const COLLAPSE_KEY = "gs.sidebar.collapsed";
const NARROW = "(max-width: 820px)";

/**
 * Portal rail chrome, extracted verbatim from the original PortalLayout:
 *
 *  - desktop: the hamburger collapses the rail to an icon-only strip, and the
 *    preference is remembered between visits;
 *  - phone: the same button slides the full rail in as an off-canvas drawer;
 *  - route changes always close the mobile drawer;
 *  - the collapse/expand transition is the same GSAP animation, skipped on the
 *    first mount and on narrow viewports.
 */
export function useSidebarChrome() {
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const portalRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const initialMount = useRef(true);

  useEffect(() => {
    window.localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  // GSAP animation for sidebar expand & collapse
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia(NARROW).matches) return;
    const aside = asideRef.current;
    const portal = portalRef.current;
    if (!aside || !portal) return;

    if (initialMount.current) {
      initialMount.current = false;
      return;
    }

    const textEls = aside.querySelectorAll(
      ".side-brand-copy, .side-label, .side-group-label, .side-top, .side-user-id",
    );

    if (collapsed) {
      gsap.to(textEls, { opacity: 0, x: -8, duration: 0.15, ease: "power1.in", overwrite: "auto" });
      gsap.to(portal, { "--sidebar-w": "68px", duration: 0.28, ease: "power2.out" });
      gsap.to(aside, {
        width: 68,
        minWidth: 68,
        maxWidth: 68,
        paddingLeft: "0.35rem",
        paddingRight: "0.35rem",
        duration: 0.28,
        ease: "power2.out",
      });
    } else {
      gsap.to(portal, { "--sidebar-w": "255px", duration: 0.32, ease: "power2.out" });
      gsap.to(aside, {
        width: 255,
        minWidth: 255,
        maxWidth: 255,
        paddingLeft: "0.75rem",
        paddingRight: "0.75rem",
        duration: 0.32,
        ease: "power2.out",
        onComplete: () => {
          gsap.fromTo(
            textEls,
            { opacity: 0, x: -6 },
            { opacity: 1, x: 0, duration: 0.2, stagger: 0.015, ease: "power1.out", overwrite: "auto" },
          );
        },
      });
    }
  }, [collapsed]);

  // Route changes always close the mobile drawer.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const isNarrow = () =>
    typeof window !== "undefined" && window.matchMedia(NARROW).matches;

  const toggleSidebar = () => {
    if (isNarrow()) setDrawerOpen((o) => !o);
    else setCollapsed((c) => !c);
  };

  return {
    moreOpen,
    setMoreOpen,
    collapsed,
    drawerOpen,
    setDrawerOpen,
    portalRef,
    asideRef,
    toggleSidebar,
  };
}
