import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Building2, ChevronRight, FileCheck2, GraduationCap, Lock, MessageSquareText, Scale, ShieldCheck, Smartphone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { HUB_URL, IS_HUB, MOBILE_APP_URL, eduHref } from '../../config/site';

const FooterLink: React.FC<{ to: string; className?: string; children: React.ReactNode }> = ({ to, className, children }) =>
  /^https?:/.test(to) ? (
    <a href={to} className={className}>
      {children}
    </a>
  ) : (
    <Link to={to} className={className}>
      {children}
    </Link>
  );

export const PublicFooter: React.FC = () => {
  const { isTagalog } = useLanguage();
  const year = new Date().getFullYear();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);

  const cityLinks: [string, string][] = IS_HUB
    ? [['/', L('GOVSERVE home', 'GOVSERVE home')]]
    : [
        ...(HUB_URL ? ([[HUB_URL, L('GOVSERVE home', 'GOVSERVE home')]] as [string, string][]) : []),
        ['/campus-aid-hub', L('Public services portal', 'Portal ng pampublikong serbisyo')],
        ['/login', L('Sign in', 'Mag-sign in')],
        ['/signup', L('Create an account', 'Gumawa ng account')],
      ];

  const badges = [
    { Icon: Lock, text: L('Encrypted connection (HTTPS)', 'Naka-encrypt na koneksyon (HTTPS)') },
    { Icon: ShieldCheck, text: L('Privacy policy under RA 10173', 'Patakaran sa privacy ayon sa RA 10173') },
    { Icon: FileCheck2, text: L('Verification code at sign-in', 'Verification code sa pag-sign in') },
  ];

  return (
    <footer className="gs site-footer" aria-label={L('Site footer', 'Footer ng site')}>
      <div className="footer-container">
        <div className="footer-top">
          <div className="footer-brand-wrap">
            <img src="/logo-system.webp" alt="" aria-hidden="true" className="footer-seal" />
            <div className="footer-brand-text">
              <div className="footer-brand-title">
                <span>GOVSERVE · QUEZON CITY</span>
                <span className="footer-civic-badge">{L('Official portal', 'Opisyal na portal')}</span>
              </div>
              <p className="footer-brand-desc">
                {IS_HUB
                  ? L(
                      'Quezon City eServices hub: one place to reach the city systems for education, disaster response, citizen records and more.',
                      'Hub ng QC eServices: iisang lugar para marating ang mga sistema ng lungsod para sa edukasyon, disaster response, rekord ng mamamayan at iba pa.'
                    )
                  : L(
                      'Official Quezon City Education & Scholarship Management portal: scholarships, bursaries and work-study for QCitizen students, in one place.',
                      'Opisyal na portal ng Edukasyon at Iskolarship ng Lungsod Quezon: iskolarship, bursary at work-study para sa mga estudyanteng QCitizen.'
                    )}
              </p>
            </div>
          </div>

          <div className="footer-cta-card">
            <div className="footer-cta-info">
              <strong>{L('Need help with an application?', 'Kailangan ng tulong sa aplikasyon?')}</strong>
              <span>{L('Talk to the scholarship help desk during office hours.', 'Makipag-usap sa help desk tuwing oras ng opisina.')}</span>
            </div>
            <FooterLink className="btn btn-primary btn-sm" to={eduHref('/contact')}>
              <MessageSquareText size={14} aria-hidden="true" />
              <span>{L('Contact support', 'Makipag-ugnayan')}</span>
            </FooterLink>
          </div>
        </div>

        <div className="footer-grid">
          <div className="footer-col">
            <h4 className="footer-col-title">
              <GraduationCap size={16} aria-hidden="true" />
              <span>{L('Scholarships', 'Iskolarship')}</span>
            </h4>
            <ul className="footer-links">
              {[
                ['/', 'Home'],
                ['/scholar-prog-available', L('Available programs', 'Mga bukas na programa')],
                ['/bursary-programs', L('Bursaries & emergency aid', 'Bursary at pang-emergency na tulong')],
                ['/work-study-programs', L('Work-study opportunities', 'Mga oportunidad sa work-study')],
                ['/newsroom', 'Newsroom'],
                ['/scholar-eguide', L('Scholar e-guide', 'Gabay ng iskolar')],
                ['/e-scholar', 'E-SCHOLAR Hub'],
              ].map(([to, label]) => (
                <li className="footer-link-item" key={to}>
                  <FooterLink to={eduHref(to)}>
                    <ChevronRight size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </FooterLink>
                </li>
              ))}
              <li className="footer-link-item">
                <a href={MOBILE_APP_URL} target="_blank" rel="noopener noreferrer">
                  <Smartphone size={13} aria-hidden="true" />
                  <span>{L('Student app for Android', 'Student app para sa Android')}</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">
              <Building2 size={16} aria-hidden="true" />
              <span>{L('City services', 'Serbisyo ng lungsod')}</span>
            </h4>
            <ul className="footer-links">
              {cityLinks.map(([to, label]) => (
                <li className="footer-link-item" key={to}>
                  <FooterLink to={to}>
                    <ChevronRight size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </FooterLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">
              <Scale size={16} aria-hidden="true" />
              <span>{L('Legal & privacy', 'Legal at privacy')}</span>
            </h4>
            <ul className="footer-links">
              {[
                ['/privacy', L('Privacy policy (RA 10173)', 'Patakaran sa privacy (RA 10173)')],
                ['/terms', L('Terms & conditions', 'Mga tuntunin at kondisyon')],
                ['/refund-policy', L('Fee disclosure & refunds', 'Bayarin at refund')],
                ['/cookies', L('Cookie & storage policy', 'Patakaran sa cookie')],
              ].map(([to, label]) => (
                <li className="footer-link-item" key={to}>
                  <FooterLink to={eduHref(to)}>
                    <ChevronRight size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </FooterLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">
              <MessageSquareText size={16} aria-hidden="true" />
              <span>{L('Help & contact', 'Tulong at kontak')}</span>
            </h4>
            <ul className="footer-links footer-channel-list">
              <li className="footer-link-item">
                <a href="tel:122">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>QC Helpline 122 · (02) 8988-4242</span>
                </a>
              </li>
              <li className="footer-link-item">
                <a href="mailto:support.edu2026@gmail.com">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>support.edu2026@gmail.com</span>
                </a>
              </li>
              <li className="footer-link-item">
                <a href="mailto:dpo@quezoncity.gov.ph">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>dpo@quezoncity.gov.ph ({L('data privacy', 'data privacy')})</span>
                </a>
              </li>
              <li className="footer-link-item">
                <span className="footer-channel-value">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>QC Hall Complex, Elliptical Rd, Diliman, Quezon City</span>
                </span>
              </li>
              <li className="footer-link-item">
                <a href="https://www.facebook.com/share/1AibfJmCmh/" target="_blank" rel="noopener noreferrer">
                  <ChevronRight size={13} aria-hidden="true" />
                  <span>QC Campus Aid Hub on Facebook</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-compliance">
          <div className="footer-compliance-badges">
            {badges.map(({ Icon, text }) => (
              <div className="compliance-badge-item" key={text}>
                <Icon size={14} aria-hidden="true" />
                <span>{text}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="footer-back-to-top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label={L('Back to top', 'Bumalik sa itaas')}
          >
            <span>{L('Back to top', 'Bumalik sa itaas')}</span>
            <ArrowUp size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="footer-bottom">
          <p className="footer-copyright">
            © {year} Quezon City Local Government Unit. {L('All rights reserved.', 'Nakalaan ang lahat ng karapatan.')}
          </p>
          <div className="footer-legal-quickrow">
            <FooterLink to={eduHref('/terms')}>{L('Terms', 'Tuntunin')}</FooterLink>
            <span>·</span>
            <FooterLink to={eduHref('/privacy')}>{L('Privacy', 'Privacy')}</FooterLink>
            <span>·</span>
            <FooterLink to={eduHref('/cookies')}>Cookies</FooterLink>
            <span>·</span>
            <FooterLink to={eduHref('/refund-policy')}>{L('Refunds', 'Refund')}</FooterLink>
            <span>·</span>
            <FooterLink to={eduHref('/contact')}>{L('Contact', 'Kontak')}</FooterLink>
          </div>
        </div>
      </div>
    </footer>
  );
};
