import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Bell, CalendarDays, Globe, MapPin, Megaphone, MessageCircleQuestion, Newspaper, Phone, Rocket, Trophy, Users, type LucideIcon } from 'lucide-react';
import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { ProgramAnnouncements } from '../../components/student/ProgramAnnouncements';
import { NewsroomViewer } from '../../components/public/NewsroomViewer';
import { FALLBACK_PROJECTS, kindLabel, postBody, postDate, postTitle, type Lang } from '../../components/public/newsroomShared';
import { getNewsroomPosts, postImageSrc, type NewsroomPost, type PostKind } from '../../api/newsroom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

type Tab = 'all' | 'announcements' | 'projects' | 'wins' | 'updates';
const TAB_KIND: Partial<Record<Tab, PostKind>> = { projects: 'project', wins: 'win', updates: 'update' };
const KIND_ICON: Record<PostKind, LucideIcon> = { project: Users, win: Trophy, update: Rocket };
const isTab = (v: string | null): v is Tab => v === 'all' || v === 'announcements' || v === 'projects' || v === 'wins' || v === 'updates';

function PostCard({ post, onOpen, featured = false }: { post: NewsroomPost; onOpen: () => void; featured?: boolean }) {
  const { isTagalog } = useLanguage();
  const L: Lang = (en, tl) => (isTagalog ? tl : en);
  const src = postImageSrc(post);
  const date = postDate(post, isTagalog);
  const Icon = KIND_ICON[post.kind];
  return (
    <article
      className={`group flex overflow-hidden rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] ${
        featured ? 'flex-col lg:flex-row' : 'flex-col'
      }`}
    >
      <button
        type="button"
        onClick={onOpen}
        className={`relative block overflow-hidden bg-[color-mix(in_srgb,var(--brand)_14%,var(--surface-2))] cursor-zoom-in ${
          featured ? 'aspect-[16/9] lg:aspect-auto lg:w-3/5 lg:min-h-[22rem]' : 'aspect-[16/9]'
        }`}
        aria-label={`${postTitle(post, isTagalog)}. ${L('Open', 'Buksan')}`}
      >
        {src ? (
          <img src={src} alt={post.image_alt || ''} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-[var(--brand)]">
            <Icon className="h-10 w-10 opacity-70" aria-hidden="true" />
          </span>
        )}
      </button>
      <div className={`flex flex-1 flex-col ${featured ? 'p-6 lg:justify-center' : 'p-4'}`}>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold">
            <Icon size={12} aria-hidden="true" /> {kindLabel(post.kind, L)}
          </span>
          {date && (
            <span className="inline-flex items-center gap-1 text-[var(--ink-soft)]">
              <CalendarDays size={12} aria-hidden="true" /> {date}
            </span>
          )}
        </div>
        <h3 className={`m-0 mt-2.5 font-heading font-bold text-[var(--heading)] leading-snug ${featured ? 'text-2xl' : 'text-base'}`}>
          <button type="button" onClick={onOpen} className="text-left hover:text-[var(--brand)] cursor-pointer">
            {postTitle(post, isTagalog)}
          </button>
        </h3>
        <p className={`m-0 mt-1.5 text-sm text-[var(--ink-soft)] leading-relaxed whitespace-pre-line ${featured ? 'line-clamp-5' : 'line-clamp-3'}`}>{postBody(post, isTagalog)}</p>
        {post.place && (
          <p className="m-0 mt-auto pt-3 flex items-center gap-1 text-xs text-[var(--ink-soft)]">
            <MapPin size={12} aria-hidden="true" /> <span className="truncate">{post.place}</span>
          </p>
        )}
      </div>
    </article>
  );
}

export function NewsroomPage() {
  const { user } = useAuth();
  const { isTagalog } = useLanguage();
  const L: Lang = (en, tl) => (isTagalog ? tl : en);
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const tab: Tab = isTab(raw) ? raw : 'all';
  const setTab = (t: Tab) => setParams(t === 'all' ? {} : { tab: t }, { replace: true });

  const [posts, setPosts] = useState<NewsroomPost[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [viewer, setViewer] = useState<{ list: NewsroomPost[]; index: number | null }>({ list: [], index: null });

  useEffect(() => {
    let alive = true;
    getNewsroomPosts()
      .then((res) => {
        if (!alive) return;
        setPosts(res.data.data);
        setState('ready');
      })
      .catch((err) => {
        console.warn('[Newsroom] could not load posts', err?.message);
        if (!alive) return;
        setPosts(FALLBACK_PROJECTS);
        setState('offline');
      });
    return () => {
      alive = false;
    };
  }, []);

  const kind = TAB_KIND[tab];
  const listed = kind ? posts.filter((p) => p.kind === kind) : posts;
  const featured = tab === 'all' ? listed.find((p) => postImageSrc(p)) ?? listed[0] : undefined;
  const rest = featured ? listed.filter((p) => p !== featured) : listed;
  const shown = tab === 'all' ? rest.slice(0, 6) : rest;
  const open = (list: NewsroomPost[], post: NewsroomPost) => setViewer({ list, index: list.indexOf(post) });
  const count = (k: PostKind) => posts.filter((p) => p.kind === k).length;

  const TABS: { id: Tab; label: string; icon: LucideIcon; n?: number }[] = [
    { id: 'all', label: L('All', 'Lahat'), icon: Newspaper },
    { id: 'announcements', label: L('Announcements', 'Mga anunsyo'), icon: Bell },
    { id: 'projects', label: L('Projects & events', 'Proyekto at event'), icon: Users, n: count('project') },
    { id: 'wins', label: L('Wins', 'Mga tagumpay'), icon: Trophy, n: count('win') },
    { id: 'updates', label: L('System updates', 'Update sa sistema'), icon: Rocket, n: count('update') },
  ];

  const emptyText: Record<PostKind, string> = {
    project: L('No projects or events posted yet.', 'Wala pang naka-post na proyekto o event.'),
    win: L('No wins posted yet. Check back soon!', 'Wala pang naka-post na tagumpay. Bumalik ulit!'),
    update: L('No system updates posted yet.', 'Wala pang naka-post na update sa sistema.'),
  };

  const CHANNELS = [
    {
      href: 'https://www.facebook.com/share/1AibfJmCmh/',
      external: true,
      icon: Megaphone,
      title: L('QC Campus Aid Hub on Facebook', 'QC Campus Aid Hub sa Facebook'),
      body: L(
        'Official announcements, application opening dates and community live Q&A sessions.',
        'Mga opisyal na anunsyo, petsa ng pagbubukas ng aplikasyon at community live Q&A.',
      ),
      more: L('Follow the page', 'I-follow ang page'),
    },
    {
      to: '/campus-aid-hub',
      icon: Globe,
      title: 'QC Campus Aid Hub',
      body: L(
        'Check official new applicant and renewal requirements, schedules, and disbursement information.',
        'Tingnan ang opisyal na requirements para sa bago at renewal, iskedyul, at impormasyon sa disbursement.',
      ),
      more: L('View requirements', 'Tingnan ang requirements'),
    },
    {
      href: 'tel:122',
      icon: Phone,
      title: L('Call Helpline 122', 'Tumawag sa Helpline 122'),
      body: L(
        'Talk to City Hall assistance officers about scholarship inquiries, follow-ups and urgent concerns.',
        'Makipag-usap sa mga officer ng City Hall para sa mga tanong, follow-up at agarang concern sa iskolarship.',
      ),
      more: L('Call 122', 'Tumawag sa 122'),
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans transition-colors duration-200 flex flex-col gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/', label: 'Home' }}
        current="Newsroom"
        eyebrow="QC Youth Development Office"
        title="Newsroom"
        description={L(
          'Everything happening with EduScholar in one place: official announcements, projects and events in the community, wins worth celebrating and updates to the system.',
          'Lahat ng nangyayari sa EduScholar sa iisang lugar: opisyal na anunsyo, mga proyekto at event sa komunidad, mga tagumpay na dapat ipagdiwang at mga update sa sistema.'
        )}
      />

      <main className="max-w-7xl w-full mx-auto flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-16 space-y-8">
        <div role="tablist" aria-label={L('Newsroom sections', 'Mga seksyon ng newsroom')} className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, icon: Icon, n }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold border transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[var(--brand)] border-[var(--brand)] text-white'
                  : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--brand)] hover:text-[var(--brand)]'
              }`}
            >
              <Icon size={15} aria-hidden="true" /> {label}
              {n ? <span className={`text-xs ${tab === id ? 'text-white/80' : 'text-[var(--ink-soft)]'}`}>{n}</span> : null}
            </button>
          ))}
        </div>

        {tab !== 'announcements' && (
          <section aria-label={TABS.find((t) => t.id === tab)?.label} className="space-y-5">
            {state === 'loading' ? (
              <div className="py-12 text-center text-sm text-[var(--ink-soft)]">{L('Loading the newsroom…', 'Nilo-load ang newsroom…')}</div>
            ) : (
              <>
                {state === 'offline' && (
                  <p className="m-0 text-xs text-[var(--ink-soft)]">{L('Showing saved stories. Some newer posts may be missing.', 'Ipinapakita ang naka-save na balita. Maaaring may kulang na bagong post.')}</p>
                )}
                {featured && <PostCard post={featured} featured onOpen={() => open(listed, featured)} />}
                {shown.length > 0 && (
                  <>
                    {tab === 'all' && <h2 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">{L('Latest stories', 'Pinakabagong balita')}</h2>}
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {shown.map((p) => (
                        <PostCard key={p.id} post={p} onOpen={() => open(listed, p)} />
                      ))}
                    </div>
                  </>
                )}
                {tab === 'all' && rest.length > shown.length && (
                  <p className="m-0 text-sm text-[var(--ink-soft)]">
                    {L('More stories in', 'Iba pang balita sa')}{' '}
                    <button type="button" onClick={() => setTab('projects')} className="font-bold text-[var(--brand)] cursor-pointer">{L('Projects & events', 'Proyekto at event')}</button>,{' '}
                    <button type="button" onClick={() => setTab('wins')} className="font-bold text-[var(--brand)] cursor-pointer">{L('Wins', 'Mga tagumpay')}</button>{' '}
                    {L('and', 'at')}{' '}
                    <button type="button" onClick={() => setTab('updates')} className="font-bold text-[var(--brand)] cursor-pointer">{L('System updates', 'Update sa sistema')}</button>.
                  </p>
                )}
                {kind && listed.length === 0 && (
                  <div className="rounded-[var(--gs-radius)] border border-dashed border-[var(--line)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--ink-soft)]">{emptyText[kind]}</div>
                )}
              </>
            )}
          </section>
        )}

        {(tab === 'all' || tab === 'announcements') && (
          <ProgramAnnouncements
            heading={tab === 'all' ? L('Announcements', 'Mga anunsyo') : L('Latest announcements', 'Pinakabagong anunsyo')}
            description={L('Official notices on application periods, deadlines, payouts and schedule changes. Newest first.', 'Opisyal na abiso tungkol sa aplikasyon, deadline, payout at pagbabago ng iskedyul. Pinakabago muna.')}
          />
        )}

        <section aria-label={L('Announcements and support', 'Mga anunsyo at suporta')} className="space-y-4">
          <div className="landing-section-heading">
            <span className="section-eyebrow">{L('Stay updated', 'Manatiling updated')}</span>
            <h2 className="m-0 font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">
              {L('Announcements and support', 'Mga anunsyo at suporta')}
            </h2>
            <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
              {L('The latest on application periods, requirements and deadlines.', 'Pinakabagong balita sa petsa ng aplikasyon, mga kailangan at deadline.')}
            </p>
          </div>
          <div className="landing-feature-grid">
            {CHANNELS.map(({ to, href, external, icon: Icon, title, body, more }, i) => {
              const inner = (
                <>
                  <div className="landing-feature-top">
                    <span className="landing-feature-number">0{i + 1}</span>
                    <span className="portal-tab-icon">
                      <Icon size={20} />
                    </span>
                  </div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <span className="landing-feature-more">
                    {more} <ArrowUpRight size={15} />
                  </span>
                  <span className="landing-feature-line" />
                </>
              );
              return to ? (
                <Link className="landing-feature-card" to={to} key={title}>
                  {inner}
                </Link>
              ) : (
                <a
                  className="landing-feature-card"
                  href={href}
                  key={title}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {inner}
                </a>
              );
            })}
          </div>
        </section>

        <section aria-label={L('Stay updated', 'Manatiling updated')} className="grid gap-4 sm:grid-cols-2">
          <div className="flex gap-3 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-4">
            <Bell className="h-5 w-5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <div>
              <h2 className="m-0 text-sm font-bold text-[var(--heading)]">{L('Get announcements as notifications', 'Matanggap ang anunsyo bilang notification')}</h2>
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
              <h2 className="m-0 text-sm font-bold text-[var(--heading)]">{L('Want us at your school or event?', 'Gusto mo kami sa inyong paaralan o event?')}</h2>
              <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
                {L('Ask a question about a post, or invite the scholarship office to your campus or barangay.', 'Magtanong tungkol sa isang post, o imbitahan ang scholarship office sa inyong kampus o barangay.')}
              </p>
              <Link to="/contact" className="mt-2 inline-block text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
                {L('Contact the help desk', 'Kontakin ang help desk')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <NewsroomViewer posts={viewer.list} index={viewer.index} onChange={(index) => setViewer((v) => ({ ...v, index }))} />
      <PublicFooter />
    </div>
  );
}

export default NewsroomPage;
