import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bell,
  CalendarDays,
  Download,
  FileCheck2,
  Fingerprint,
  IdCard,
  Info,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { useLanguage } from '../../context/LanguageContext';
import { getMobileAppRelease, mobileAppDownloadHref, type MobileAppRelease } from '../../api/mobileApp';

const formatSize = (bytes: number) => (bytes ? `${(bytes / 1048576).toFixed(1)} MB` : '');

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' });
};

const isIos = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent);

export function MobileAppPage() {
  const { isTagalog } = useLanguage();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);
  const [release, setRelease] = useState<MobileAppRelease | null>(null);
  const [failed, setFailed] = useState(false);
  const [onIphone] = useState(isIos);

  useEffect(() => {
    let alive = true;
    getMobileAppRelease()
      .then((res) => alive && setRelease(res.data))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const href = mobileAppDownloadHref(release?.downloadPath);
  const qrValue = useMemo(() => new URL(href, window.location.origin).href, [href]);

  const facts = [
    { label: L('Version', 'Bersyon'), value: release?.version ?? (failed ? L('Latest', 'Pinakabago') : '…') },
    { label: L('File size', 'Laki ng file'), value: release ? formatSize(release.size) : '…' },
    { label: L('Updated', 'Na-update'), value: release ? formatDate(release.publishedAt) : '…' },
    { label: L('Works on', 'Gumagana sa'), value: `${release?.minAndroid ?? 'Android 7.0'}+` },
  ];

  const features = [
    { icon: FileCheck2, title: L('Track your application', 'Subaybayan ang aplikasyon'), text: L('See each step from submission to payout.', 'Makita ang bawat hakbang hanggang payout.') },
    { icon: Bell, title: L('Instant updates', 'Agarang balita'), text: L('Get notified when a document is checked or a payout is released.', 'Maabisuhan kapag nasuri ang dokumento o na-release ang payout.') },
    { icon: Wallet, title: L('Payouts and wallet', 'Payout at wallet'), text: L('Link GCash or Maya and see your next payout.', 'I-link ang GCash o Maya at makita ang susunod na payout.') },
    { icon: IdCard, title: L('Digital Scholar ID', 'Digital Scholar ID'), text: L('Carry your Scholar ID with a QR code.', 'Dalhin ang Scholar ID na may QR code.') },
    { icon: CalendarDays, title: L('Deadlines', 'Mga deadline'), text: L('Renewal dates and events from QCYDO.', 'Petsa ng renewal at mga event ng QCYDO.') },
    { icon: Fingerprint, title: L('Fingerprint sign-in', 'Pag-sign in gamit ang fingerprint'), text: L('Open the app quickly and safely.', 'Buksan ang app nang mabilis at ligtas.') },
  ];

  const steps = [
    { title: L('Download the file', 'I-download ang file'), text: L('Tap "Download for Android" on your phone, or scan the QR code from a computer.', 'Pindutin ang "Download for Android" sa phone, o i-scan ang QR code mula sa computer.') },
    { title: L('Open it', 'Buksan ito'), text: L('Open the downloaded file from your notifications or the Downloads folder.', 'Buksan ang file mula sa notifications o sa Downloads folder.') },
    { title: L('Allow the install', 'Payagan ang pag-install'), text: L('If Android asks, allow your browser or file manager to "Install unknown apps", then tap Install.', 'Kung magtanong ang Android, payagan ang "Install unknown apps", saka pindutin ang Install.') },
    { title: L('Sign in', 'Mag-sign in'), text: L('Use the same email and password as your EduScholar student account.', 'Gamitin ang parehong email at password ng iyong EduScholar account.') },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans flex flex-col gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/', label: 'Home' }}
        current={L('Mobile app', 'Mobile app')}
        eyebrow={L('For students', 'Para sa mga estudyante')}
        title={L('EduScholar for Android', 'EduScholar para sa Android')}
        description={L(
          'Apply, upload documents, track your scholarship and get payout updates from your phone. Free from the Quezon City Youth Development Office.',
          'Mag-apply, mag-upload ng dokumento, subaybayan ang iskolarship at makakuha ng balita sa payout mula sa iyong phone. Libre mula sa QCYDO.'
        )}
      />

      <main className="gs-container flex-1 py-8 sm:py-10 pb-16 space-y-10">
        <section aria-labelledby="app-download" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] items-stretch">
          <div className="rounded-[var(--gs-radius-lg)] border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-sm)] flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <img src="/logo-system.webp" alt="" aria-hidden="true" className="h-16 w-16 rounded-[var(--gs-radius)] border border-[var(--line)] bg-white p-1.5" />
              <div className="min-w-0">
                <h2 id="app-download" className="m-0 text-xl sm:text-2xl font-bold text-[var(--heading)]">
                  EduScholar Student
                </h2>
                <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">GOVSERVE · Quezon City</p>
              </div>
            </div>

            {onIphone && (
              <p role="note" className="m-0 flex gap-2 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--brand-soft)] p-3 text-sm text-[var(--ink)]">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--brand)]" aria-hidden="true" />
                {L(
                  'This app is for Android phones. On an iPhone, keep using the EduScholar website in Safari; it works the same way.',
                  'Para sa Android ang app na ito. Sa iPhone, gamitin ang EduScholar website sa Safari; pareho lang ang gamit.'
                )}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <a className="btn btn-primary btn-lg" href={href} download data-testid="app-download">
                <Download size={18} aria-hidden="true" /> {L('Download for Android', 'I-download para sa Android')}
              </a>
              <Link className="btn btn-ghost btn-lg" to="/login">
                {L('Use the website instead', 'Gamitin ang website')}
              </Link>
            </div>

            <dl className="m-0 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {facts.map((f) => (
                <div key={f.label} className="rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line)] p-3">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">{f.label}</dt>
                  <dd className="m-0 mt-1 font-bold text-[var(--heading)]">{f.value}</dd>
                </div>
              ))}
            </dl>

            <p className="m-0 flex gap-2 text-sm text-[var(--ink-soft)]">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[var(--ok)]" aria-hidden="true" />
              {L(
                'Only download the app from this page. The official file is signed by the EduScholar team, and the city will never ask for your password outside the app or website.',
                'Dito lang i-download ang app. Ang opisyal na file ay pirmado ng EduScholar team, at hindi hihingin ng lungsod ang iyong password sa labas ng app o website.'
              )}
            </p>
          </div>

          <div className="hidden lg:flex rounded-[var(--gs-radius-lg)] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-sm)] flex-col items-center justify-center gap-4 text-center">
            <div className="rounded-[var(--gs-radius)] bg-white p-3">
              <QRCodeSVG value={qrValue} size={180} level="M" title={L('QR code to download the app', 'QR code para i-download ang app')} />
            </div>
            <p className="m-0 text-sm text-[var(--ink-soft)] max-w-[22ch]">
              <Smartphone className="inline h-4 w-4 mr-1 align-[-3px]" aria-hidden="true" />
              {L('On a computer? Scan this with your Android phone.', 'Nasa computer? I-scan ito gamit ang Android phone.')}
            </p>
          </div>
        </section>

        <section aria-labelledby="app-install" className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[var(--gs-radius-lg)] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-sm)]">
            <h2 id="app-install" className="m-0 text-lg font-bold text-[var(--heading)]">
              {L('How to install', 'Paano i-install')}
            </h2>
            <ol className="m-0 mt-4 p-0 list-none space-y-4">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="h-8 w-8 shrink-0 rounded-full bg-[var(--brand)] text-[color:var(--on-brand)] font-bold text-sm flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="min-w-0 pt-1">
                    <b className="block text-[var(--heading)]">{s.title}</b>
                    <span className="block mt-0.5 text-sm text-[var(--ink-soft)]">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-[var(--gs-radius-lg)] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-sm)]">
            <h2 className="m-0 text-lg font-bold text-[var(--heading)]">
              {L("What's new", 'Mga bago')} {release?.version ? <span className="text-[var(--ink-soft)] font-semibold">· {release.version}</span> : null}
            </h2>
            {release?.notes.length ? (
              <ul className="m-0 mt-4 pl-5 space-y-2 text-sm text-[var(--ink)]">
                {release.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            ) : (
              <p className="m-0 mt-4 text-sm text-[var(--ink-soft)]">
                {failed ? L('Release notes are not available right now.', 'Wala pang release notes sa ngayon.') : L('Loading…', 'Naglo-load…')}
              </p>
            )}
            <p className="m-0 mt-4 text-sm text-[var(--ink-soft)]">
              {L(
                'Already installed? Download again and install over it to update. Your account and data stay the same.',
                'Naka-install na? I-download ulit at i-install para mag-update. Hindi mawawala ang account at data mo.'
              )}
            </p>
          </div>
        </section>

        <section aria-labelledby="app-features">
          <h2 id="app-features" className="m-0 text-lg font-bold text-[var(--heading)]">
            {L('What you can do in the app', 'Ano ang magagawa mo sa app')}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] flex gap-3">
                <span className="h-10 w-10 shrink-0 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                  <f.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <b className="block text-[var(--heading)]">{f.title}</b>
                  <span className="block mt-0.5 text-sm text-[var(--ink-soft)]">{f.text}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-6 mb-0 text-sm text-[var(--ink-soft)]">
            {L('The app is for students. Staff and school coordinators keep using the website.', 'Para sa mga estudyante ang app. Ang staff at school coordinator ay sa website pa rin.')}
          </p>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

export default MobileAppPage;
