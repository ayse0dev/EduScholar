import { Link } from 'react-router-dom';
import { Bell, MessageCircleQuestion } from 'lucide-react';
import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { ProgramAnnouncements } from '../../components/student/ProgramAnnouncements';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export function AnnouncementsPage() {
  const { user } = useAuth();
  const { isTagalog } = useLanguage();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans transition-colors duration-200 flex flex-col gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/', label: 'Home' }}
        current={L('Announcements', 'Mga anunsyo')}
        eyebrow="QC Youth Development Office"
        title={L('Announcements', 'Mga anunsyo')}
        description={L(
          'Official news from the Quezon City scholarship office: application periods, deadlines, payouts and schedule changes for scholarships, bursaries and work-study.',
          'Opisyal na balita mula sa scholarship office ng Quezon City: mga panahon ng aplikasyon, deadline, payout at pagbabago ng iskedyul para sa scholarship, bursary at work-study.'
        )}
      />

      <main className="max-w-7xl w-full mx-auto flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-16 space-y-8">
        <ProgramAnnouncements
          heading={L('Latest updates', 'Pinakabagong balita')}
          description={L('Newest first. Filter by program.', 'Pinakabago muna. I-filter ayon sa programa.')}
        />

        <section aria-label={L('Stay updated', 'Manatiling updated')} className="grid gap-4 sm:grid-cols-2">
          <div className="flex gap-3 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-4">
            <Bell className="h-5 w-5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <div>
              <h2 className="m-0 text-sm font-bold text-[var(--heading)]">{L('Get these as notifications', 'Matanggap bilang notification')}</h2>
              <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
                {user
                  ? L('New announcements also appear in your portal notifications.', 'Lumalabas din ang mga bagong anunsyo sa notifications ng iyong portal.')
                  : L('Signed-in students also get new announcements in their portal notifications.', 'Natatanggap din ng naka-sign in na estudyante ang mga bagong anunsyo sa notifications ng portal.')}
              </p>
              <Link to={user ? '/notifications' : '/login'} className="mt-2 inline-block text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
                {user ? L('Open notifications', 'Buksan ang notifications') : L('Sign in', 'Mag-sign in')}
              </Link>
            </div>
          </div>
          <div className="flex gap-3 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-4">
            <MessageCircleQuestion className="h-5 w-5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <div>
              <h2 className="m-0 text-sm font-bold text-[var(--heading)]">{L('Questions about an announcement?', 'May tanong tungkol sa anunsyo?')}</h2>
              <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
                {L('Send an inquiry to the QCYDO help desk.', 'Magpadala ng inquiry sa QCYDO help desk.')}
              </p>
              <Link to="/contact" className="mt-2 inline-block text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
                {L('Contact the help desk', 'Kontakin ang help desk')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
