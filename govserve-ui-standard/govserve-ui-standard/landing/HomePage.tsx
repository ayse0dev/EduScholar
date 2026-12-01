import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarCheck, CalendarDays, FileText, MessageCircle, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import gsap from "gsap";
import { db } from "../../lib/eprovider/client";
import { citizenApiEnabled } from "../../lib/eprovider/citizen-api";
import { useCitizenAnnouncements } from "../../hooks/useCitizenAnnouncements";
import type { CityUpdate } from "../../lib/eprovider/announcements";
import { Magnetic } from "../../components/ui/anim";
import { SkeletonAnnouncements } from "../../components/ui/Skeleton";
import AnnouncementPhoto from "../../components/announcements/AnnouncementPhoto";
import AnnouncementEngagement from "../../components/announcements/AnnouncementEngagement";
import { useI18n } from "../../lib/i18n";
import { claimText, isClaimPublishable } from "../../lib/content/claims";
import { channelById } from "../../lib/content/contact-channels";

export type Service = {
  id: string;
  name: string;
  category: string;
  summary: string | null;
  sla_days: number;
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  category: string;
  published_at: string;
  photo: string | null;
  like_count?: number;
  comment_count?: number;
  viewer_liked?: boolean | null;
};

/** Announcements arrive from the API with an optional category; the fallback
 * label is translated at the call site, which knows the active locale. */
export function toPublicAnnouncement(update: CityUpdate, fallbackCategory: string): Announcement {
  return {
    id: update.id,
    title: update.title,
    body: update.body ?? "",
    category: update.category ?? fallbackCategory,
    published_at: update.published_at ?? "",
    photo: update.photo,
    like_count: update.like_count,
    comment_count: update.comment_count,
    viewer_liked: update.viewer_liked,
  };
}

export /** Public reads are allowed without an account — the tables permit anonymous SELECT. */
function usePublic<T>(table: string, query: string, enabled = true) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!enabled) {
      setRows([]);
      setLoading(false);
      return;
    }
    let active = true;
    db.select(table, query)
      .then((d) => active && setRows(Array.isArray(d) ? (d as T[]) : []))
      .catch(() => active && setRows([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [enabled, table, query]);
  return { rows, loading };
}

export const SERVICES_QUERY =
  "select=id,name,category,summary,sla_days&is_active=eq.true&order=category,name";

export const ANNOUNCEMENTS_QUERY =
  "select=id,title,body,category,published_at,photo&is_published=eq.true&order=published_at.desc&limit=20";

/**
 * Hero figures are derived from live data or a published source — never typed
 * by hand (claim register C1/C2). The announcements figure is the count the
 * feed returned for this visit; 122 is the QC Helpline published on
 * quezoncity.gov.ph/contact-us.
 */
function heroStats(announcements: number, locale: "en" | "tl") {
  const helpline = channelById("hotline");
  return [
    {
      value: "24/7",
      label: isClaimPublishable("intake.always-open") ? claimText("intake.always-open", locale) : "",
    },
    {
      value: helpline?.value ?? "",
      label: isClaimPublishable("helpline.qc-122") ? claimText("helpline.qc-122", locale) : "",
    },
    {
      value: announcements > 0 ? String(announcements) : "—",
      label: isClaimPublishable("announcements.count") ? claimText("announcements.count", locale) : "",
    },
  ].filter((stat) => stat.label && stat.value);
}

const HIGHLIGHT_ICONS = [FileText, CalendarCheck, MessageCircle];
const HIGHLIGHT_KEYS = [
  ["home.highlightApply.title", "home.highlightApply.body"],
  ["home.highlightBook.title", "home.highlightBook.body"],
  ["home.highlightAsk.title", "home.highlightAsk.body"],
] as const;

export default function Home() {
  const { locale, t } = useI18n();
  {/*const { rows: services} = usePublic<Service>("services", SERVICES_QUERY);*/}
  const legacyAnnouncements = usePublic<Announcement>("announcements", ANNOUNCEMENTS_QUERY, !citizenApiEnabled);
  const apiAnnouncements = useCitizenAnnouncements(20, undefined, citizenApiEnabled);
  const announcements = citizenApiEnabled
    ? apiAnnouncements.rows.map((row) => toPublicAnnouncement(row, t("home.updateCategory")))
    : legacyAnnouncements.rows;
  const announcementsLoading = citizenApiEnabled ? apiAnnouncements.loading : legacyAnnouncements.loading;
  const announcementsError = citizenApiEnabled ? apiAnnouncements.error : null;
  {/*const popular = services.slice(0, 4);*/}

  const homeRef = useRef<HTMLDivElement>(null);

  // GSAP Scroll & Entrance Animations
  useEffect(() => {
    if (homeRef.current) {
      // 1. Hero entrance
      gsap.fromTo(
        homeRef.current.querySelectorAll(".landing-hero-gsap"),
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power2.out" }
      );

      // 2. Sections scroll observer animations
      const sections = homeRef.current.querySelectorAll(".landing-section-gsap");
      sections.forEach((sec) => {
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                gsap.fromTo(
                  entry.target,
                  { opacity: 0, y: 28 },
                  { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }
                );
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12 }
        );
        observer.observe(sec);
      });
    }
  }, []);

  return (
    <div ref={homeRef} className="landing-root">
      <section className="landing-hero" style={{ position: "relative", overflow: "hidden" }}>
        <div className="container landing-hero-grid" style={{ position: "relative", zIndex: 1 }}>
          <div className="landing-hero-copy landing-hero-gsap">
            <span className="landing-kicker"><Sparkles size={14} /> {t("home.kicker")}</span>
            <h1>{t("home.titleLead")} <em>{t("home.titleEmphasis")}</em></h1>
            <p className="landing-hero-lead">
              {t("home.lead")}
            </p>
            <div className="hero-actions landing-actions">
              <Magnetic>
                <Link className="btn btn-primary btn-lg" to="/signup">
                  {t("home.ctaCreate")} <ArrowRight size={18} />
                </Link>
              </Magnetic>
              {/*<Link className="btn btn-outline btn-lg" to="/services">Browse services &amp; verify</Link>*/}
            </div>
            <Link className="landing-mobile-spotlight" to="/mobile">
              <span className="landing-mobile-spotlight-icon"><Smartphone size={18} /></span>
              <span><strong>{t("home.mobileSpotlight")}</strong><small>{t("home.mobileSpotlightSub")}</small></span>
              <ArrowUpRight size={17} />
            </Link>
            <div className="landing-trust-row">
              <Link className="landing-trust-mark" to="/legals/privacy"><span className="landing-trust-dot" /> {t("home.trustEncrypted")}</Link>
              <span className="landing-trust-separator" />
              <span className="muted small">{t("home.trustForResidents")}</span>
            </div>
          </div>

          <div className="landing-hero-visual landing-hero-gsap" role="img" aria-label={t("home.previewDesk")}>
            <div className="landing-orb landing-orb-one" />
            <div className="landing-orb landing-orb-two" />
            <div className="landing-preview-card">
              <div className="landing-preview-topline">
                <span className="landing-preview-status"><span /> {t("home.previewSample")}</span>
                <span className="landing-preview-caption">{t("home.previewCaption")}</span>
              </div>
              <div className="landing-preview-title">
                <span className="portal-tab-icon"><FileText size={20} /></span>
                <div><span className="small muted">{t("home.previewDesk")}</span><strong>{t("home.previewQuestion")}</strong></div>
              </div>
              <div className="landing-preview-list">
                <Link to="/portal/services"><span className="landing-preview-number">01</span><span>{t("home.previewApply")}</span><ArrowRight size={15} /></Link>
                <Link to="/verify"><span className="landing-preview-number">02</span><span>{t("home.previewVerify")}</span><ArrowRight size={15} /></Link>
                <Link to="/portal/engagement"><span className="landing-preview-number">03</span><span>{t("home.previewHeard")}</span><ArrowRight size={15} /></Link>
              </div>
              <div className="landing-preview-footer"><span>{t("home.previewFooter")}</span><span className="landing-preview-seal">QC</span></div>
            </div>
            <div className="landing-float-card landing-float-card-top"><span className="landing-float-icon"><CalendarCheck size={16} /></span><span><strong>{t("home.floatAppointments")}</strong><small>{t("home.floatAppointmentsSub")}</small></span></div>
            <div className="landing-float-card landing-float-card-bottom"><span className="landing-float-icon is-gold"><MessageCircle size={16} /></span><span><strong>{t("home.floatInformed")}</strong><small>{t("home.floatInformedSub")}</small></span></div>
          </div>
        </div>

        <div className="container landing-stats landing-hero-gsap" style={{ position: "relative", zIndex: 1 }}>
          {heroStats(announcements.length, locale).map((s, index) => (
            <div className="landing-stat" key={s.label}>
              <span className="landing-stat-index">0{index + 1}</span>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="block landing-section landing-section-intro landing-section-gsap">
        <div className="container">
          <div className="landing-section-heading">
            <span className="section-eyebrow">{t("home.sectionEyebrow")}</span>
            <h2>{t("home.sectionTitle")}</h2>
            <p>{t("home.sectionBody")}</p>
          </div>
          <div className="landing-feature-grid">
            {HIGHLIGHT_KEYS.map(([titleKey, bodyKey], index) => {
              const Icon = HIGHLIGHT_ICONS[index];
              return (
                <article className="landing-feature-card" key={titleKey}>
                  <div className="landing-feature-top"><span className="landing-feature-number">0{index + 1}</span><span className="portal-tab-icon"><Icon size={20} /></span></div>
                  <h3>{t(titleKey)}</h3>
                  <p>{t(bodyKey)}</p>
                  <span className="landing-feature-line" />
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="block landing-section landing-mobile-promo-section landing-section-gsap">
        <div className="container">
          <div className="landing-mobile-promo">
            <div className="landing-mobile-promo-icon"><Smartphone size={29} /></div>
            <div className="landing-mobile-promo-copy">
              <span className="section-eyebrow">{t("home.mobileEyebrow")}</span>
              <h2>{t("home.mobileTitle")}</h2>
              <p>{t("home.mobileBody")}</p>
              <div className="landing-mobile-promo-meta"><span><ShieldCheck size={14} /> {t("home.mobileMetaOfficial")}</span><span><Smartphone size={14} /> {t("home.mobileMetaAndroid")}</span></div>
            </div>
            <Link className="btn btn-primary btn-lg" to="/mobile">{t("home.mobileCta")} <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      {/*<section className="block landing-section landing-services-section landing-section-gsap">
        <div className="container">
          <div className="landing-section-heading landing-section-heading-row">
            <div><span className="section-eyebrow">Start here</span><h2>Popular services</h2><p>Frequently requested certificates, permits and programs.</p></div>
            <Link className="btn btn-outline" to="/services">View all services &amp; verify <ArrowRight size={16} /></Link>
          </div>
          {servicesLoading ? (
            <SkeletonLandingServices count={4} />
          ) : (
            <div className="landing-services-grid">
              {popular.map((s, index) => (
                <article className="landing-service-card" key={s.id}>
                  <span className="landing-service-index">0{index + 1}</span>
                  <div><h3>{s.name}</h3><p>{s.summary}</p></div>
                  <div className="landing-service-meta"><span>{s.sla_days} working days</span><ArrowUpRight size={17} /></div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>*/}

      {(announcementsLoading || announcements.length > 0 || announcementsError) && (
        <section className="block landing-section landing-section-gsap">
          <div className="container">
            <div className="landing-section-heading landing-section-heading-row"><div><span className="section-eyebrow">{t("home.updatesEyebrow")}</span><h2>{t("home.updatesTitle")}</h2><p>{t("home.updatesBody")}</p></div><Link className="text-link" to="/announcements">{t("home.updatesAll")} <ArrowRight size={15} /></Link></div>
            {announcementsLoading ? (
              <SkeletonAnnouncements count={3} />
            ) : announcementsError ? (
              <div className="alert alert-info" role="status">{t("home.updatesUnavailable")}</div>
            ) : (
              <ul className="announcement-grid landing-announcement-grid">
                {announcements.slice(0, 3).map((a) => <PublicAnnouncementCard key={a.id} a={a} bodyLength={140} />)}
              </ul>
            )}
          </div>
        </section>
      )}

      <section className="block landing-section landing-cta-section landing-section-gsap">
        <div className="container landing-cta">
          <div><span className="section-eyebrow section-eyebrow-light">{t("home.ctaEyebrow")}</span><h2>{t("home.ctaTitle")}</h2><p>{t("home.ctaBody")}</p></div>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to="/signup">{t("home.ctaCreate")} <ArrowRight size={17} /></Link>
            {/*<Link className="landing-cta-link" to="/services?tab=verify">Verify a document</Link>*/}
          </div>
        </div>
      </section>
    </div>
  );
}

export /**
 * Premium announcement card for the public routes (landing "Latest
 * announcements" and the full /announcements page).
 */
function PublicAnnouncementCard({ a, bodyLength }: { a: Announcement; bodyLength?: number }) {
  const body = bodyLength ? a.body?.slice(0, bodyLength) : a.body;
  return (
    <li className="announcement-card">
      <div className="announcement-card-head">
        <span className="announcement-kind-badge kind-general">{a.category || "City update"}</span>
      </div>
      <h3 className="announcement-card-title">{a.title}</h3>
      {citizenApiEnabled && (
        <AnnouncementEngagement
          announcementId={a.id}
          initialLikeCount={a.like_count}
          initialCommentCount={a.comment_count}
          initialViewerLiked={a.viewer_liked}
        />
      )}
      {a.photo && (
        <div className="announcement-card-media">
          <AnnouncementPhoto photo={a.photo} alt={a.title} maxWidth="100%" />
        </div>
      )}
      {body && <p className="announcement-card-body">{body}{bodyLength && a.body && a.body.length > bodyLength ? "…" : ""}</p>}
      {a.published_at && (
        <div className="announcement-card-meta">
          <CalendarDays size={13} aria-hidden="true" />
          <span>{new Date(a.published_at).toLocaleDateString()}</span>
        </div>
      )}
    </li>
  );
}
