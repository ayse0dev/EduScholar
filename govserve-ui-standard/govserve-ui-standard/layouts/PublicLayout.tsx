import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import gsap from "gsap";
import AiAssistant from "../components/assistant/AiAssistant";
import SystemBrand from "../components/ui/SystemBrand";
import { StatusPill } from "../components/ui/StatusPill";
import InteractiveLandingBackground from "../components/ui/InteractiveLandingBackground";
import PublicFooter from "../components/navigation/PublicFooter";
import LanguagePreference from "../components/ui/LanguagePreference";
import { useT } from "../lib/i18n";

const AUTH_PATHS = ["/login", "/signup", "/staff/login", "/register"];

type MessageKey = Parameters<ReturnType<typeof useT>>[0];

const NAV: { to: string; key: MessageKey; end?: boolean }[] = [
  { to: "/", key: "chrome.nav.home", end: true },
  { to: "/citizen", key: "chrome.nav.citizens" },
  { to: "/mobile", key: "chrome.nav.mobile" },
  { to: "/announcements", key: "chrome.nav.announcements" },
  { to: "/how-it-works", key: "chrome.nav.howItWorks" },
  { to: "/verify", key: "chrome.nav.verify" },
  { to: "/status", key: "chrome.nav.status" },
  { to: "/legals", key: "chrome.nav.legals" },
  { to: "/contact", key: "chrome.nav.contact" },
];


export default function PublicLayout() {
  const { pathname } = useLocation();
  const t = useT();
  const isAuthPage = AUTH_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
  const mainRef = useRef<HTMLElement>(null);

  // GSAP Smooth Page Change Animation
  useEffect(() => {
    if (mainRef.current) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      gsap.fromTo(
        mainRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.38, ease: "power2.out" }
      );
    }
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">{t("chrome.skipToMain")}</a>
      {/* Interactive dynamic particle canvas for all public pages */}
      <InteractiveLandingBackground fixed={true} />

      {!isAuthPage && (
        <header className="site-header">
          <div className="container header-bar">
            <Link to="/" className="brand">
              <SystemBrand />
            </Link>
            <nav className="nav-pills">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className="nav-pill">
                  {t(n.key)}
                </NavLink>
              ))}
            </nav>
            <div className="header-actions">
              <LanguagePreference />
              <StatusPill />
              <Link className="btn btn-primary btn-sm" to="/login">{t("chrome.nav.signIn")}</Link>
            </div>
          </div>
        </header>
      )}
      <main id="main" ref={mainRef} style={{ position: "relative", zIndex: 1 }}>
        <Outlet />
      </main>
      {!isAuthPage && <PublicFooter />}
      <AiAssistant />
    </>
  );
}
