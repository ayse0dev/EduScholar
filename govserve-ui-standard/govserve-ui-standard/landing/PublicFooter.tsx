/**
 * One shared public footer (Legal/Registration plan §3.1, LEGAL-006).
 *
 * Everything citizen-facing here is translated, and the two kinds of claim the
 * footer makes are never typed into the component:
 *   • security/compliance badges come from the approved claims register
 *     (`src/lib/content/claims.ts`) — wording that fails verification cannot be
 *     rendered at all;
 *   • contact details come from the contact registry
 *     (`src/lib/content/contact-channels.ts`) — a channel appears only once it
 *     has been verified with the owning office.
 */
import { Link } from "react-router-dom";
import {
  ArrowUp,
  Building2,
  ChevronRight,
  FileCheck2,
  Lock,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useI18n } from "../../lib/i18n";
import { claimText, isClaimPublishable } from "../../lib/content/claims";
import { publicChannels, socialHref } from "../../lib/content/contact-channels";
import { CookieSettingsButton } from "../consent/CookieNotice";

/**
 * Security and compliance badges, in the order they are shown.
 *
 * The ids are the register's (claims.json) — the text is never typed here, and
 * a claim that is pending, unapproved or past its review date renders nothing
 * rather than an unverified sentence.
 */
const BADGES = [
  { id: "privacy.ra10173-requirements", Icon: ShieldCheck },
  { id: "transport.https", Icon: Lock },
  { id: "data.row-level-security", Icon: ShieldCheck },
  { id: "verification.verification-code", Icon: FileCheck2 },
] as const;

export default function PublicFooter() {
  const { locale, t } = useI18n();
  const currentYear = new Date().getFullYear();
  const channels = publicChannels("general");
  const facebook = socialHref();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="site-footer" aria-label={t("chrome.footer.aria")}>
      <div className="footer-container">
        {/* Top Branding and AI Quick Assistant Callout */}
        <div className="footer-top">
          <div className="footer-brand-wrap">
            <img
              src="/govserve-seal.png"
              alt=""
              aria-hidden="true"
              className="footer-seal"
            />
            <div className="footer-brand-text">
              <div className="footer-brand-title">
                <span>GOVSERVE · QUEZON CITY</span>
                <span className="footer-civic-badge">{t("footer.officialBadge")}</span>
              </div>
              <p className="footer-brand-desc">{t("footer.brand.desc")}</p>
            </div>
          </div>

          <div className="footer-cta-card">
            <div className="footer-cta-info">
              <strong>{t("footer.cta.title")}</strong>
              <span>{t("footer.cta.body")}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const launcher = document.querySelector<HTMLButtonElement>(".ai-launcher");
                if (launcher) launcher.click();
              }}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>{t("footer.cta.action")}</span>
            </button>
          </div>
        </div>

        {/* 4-Column Structured Link Architecture */}
        <div className="footer-grid">
          {/* Column 1: City Services & Portal */}
          <div className="footer-col">
            <h4 className="footer-col-title">
              <Building2 size={16} aria-hidden="true" />
              <span>{t("footer.services")}</span>
            </h4>
            <ul className="footer-links">
              <li className="footer-link-item">
                <Link to="/services/all">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.allServices")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/portal/services">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.onlineApplications")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/portal/requests">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.trackRequests")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/verify">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.verify")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/mobile">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.mobile")}</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Legal & Governance */}
          <div className="footer-col">
            <h4 className="footer-col-title">
              <Scale size={16} aria-hidden="true" />
              <span>{t("footer.legal")}</span>
            </h4>
            <ul className="footer-links">
              <li className="footer-link-item">
                <Link to="/legals/terms">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.terms")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/legals/privacy">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.privacy")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/legals/cookies">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.cookies")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/legals/refund">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.refund")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/legals/platform-policies">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.platformPolicies")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/legals">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.allLegal")}</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Transparency & Platform */}
          <div className="footer-col">
            <h4 className="footer-col-title">
              <FileCheck2 size={16} aria-hidden="true" />
              <span>{t("footer.transparency")}</span>
            </h4>
            <ul className="footer-links">
              <li className="footer-link-item">
                <Link to="/how-it-works">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.howItWorks")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/announcements">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.announcements")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/status">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.status")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/citizen">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.citizenHub")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/registration-report">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.registrationStatus")}</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Help & Contact — links plus the verified channels */}
          <div className="footer-col">
            <h4 className="footer-col-title">
              <MessageSquareText size={16} aria-hidden="true" />
              <span>{t("footer.help")}</span>
            </h4>
            <ul className="footer-links">
              <li className="footer-link-item">
                <Link to="/contact">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.contact")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/help">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.helpDesk")}</span>
                </Link>
              </li>
              <li className="footer-link-item">
                <Link to="/login">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>{t("footer.link.login")}</span>
                </Link>
              </li>
            </ul>

            <h4 className="footer-col-title footer-col-title-channels">
              <MessageSquareText size={16} aria-hidden="true" />
              <span>{t("footer.channels.title")}</span>
            </h4>
            <ul className="footer-links footer-channel-list">
              {channels.map((c) => (
                <li className="footer-link-item" key={c.id}>
                  {c.href ? (
                    <a href={c.href}>
                      <ChevronRight size={13} aria-hidden="true" />
                      <span>{c.value}</span>
                    </a>
                  ) : (
                    <span className="footer-channel-value">
                      <ChevronRight size={13} aria-hidden="true" />
                      <span>{c.value}</span>
                    </span>
                  )}
                </li>
              ))}
              {facebook ? (
                <li className="footer-link-item">
                  <a href={facebook} target="_blank" rel="noopener noreferrer">
                    <ChevronRight size={13} aria-hidden="true" />
                    <span>{t("contact.channel.facebook")}</span>
                  </a>
                </li>
              ) : null}
            </ul>
            {!facebook || channels.every((c) => c.id === "hotline" || c.id === "office" || c.id === "hours") ? (
              <p className="footer-channel-note small muted">{t("footer.channels.pending")}</p>
            ) : null}
          </div>
        </div>

        {/* Security & Compliance Badges — text comes from the claims register */}
        <div className="footer-compliance">
          <div className="footer-compliance-badges">
            {BADGES.filter(({ id }) => isClaimPublishable(id)).map(({ id, Icon }) => (
              <div className="compliance-badge-item" key={id}>
                <Icon size={14} aria-hidden="true" />
                <span>{claimText(id, locale)}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="footer-back-to-top"
            onClick={scrollToTop}
            aria-label={t("chrome.backToTop")}
          >
            <span>{t("footer.backToTop")}</span>
            <ArrowUp size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Bottom Copyright and Quick Canonical Links */}
        <div className="footer-bottom">
          <p className="footer-copyright">{t("footer.copyright", { year: currentYear })}</p>

          <div className="footer-legal-quickrow">
            <Link to="/legals/terms">{t("footer.link.terms")}</Link>
            <span>·</span>
            <Link to="/legals/privacy">{t("footer.link.privacy")}</Link>
            <span>·</span>
            <Link to="/legals/cookies">{t("footer.link.cookies")}</Link>
            <span>·</span>
            <Link to="/legals/refund">{t("footer.link.refund")}</Link>
            <span>·</span>
            <Link to="/legals/platform-policies">{t("footer.link.platformPolicies")}</Link>
            <span>·</span>
            <Link to="/status">{t("footer.link.status")}</Link>
            <span>·</span>
            <Link to="/verify">{t("footer.link.verify")}</Link>
            <span>·</span>
            <CookieSettingsButton className="footer-link-button" />
          </div>
        </div>
      </div>
    </footer>
  );
}
