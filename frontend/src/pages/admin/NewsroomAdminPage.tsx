import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ImagePlus, Newspaper, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  createNewsroomPost,
  deleteNewsroomPost,
  getAllNewsroomPosts,
  getFacebookStatus,
  postImageSrc,
  shareNewsroomPost,
  updateNewsroomPost,
  type NewsroomPost,
  type PostInput,
  type PostKind,
} from '../../api/newsroom';

const KINDS: { id: PostKind; label: string; hint: string }[] = [
  { id: 'project', label: 'Project or event', hint: 'Campus visits, booths, city events, outreach.' },
  { id: 'win', label: 'Win or milestone', hint: 'Achievements, records, awards, success stories.' },
  { id: 'update', label: 'System update', hint: 'New features or changes in EduScholar.' },
];
const KIND_LABEL: Record<PostKind, string> = { project: 'Project', win: 'Win', update: 'System update' };
const MAX_SIDE = 1600;

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

interface Draft {
  id: number | null;
  kind: PostKind;
  title: string;
  body: string;
  place: string;
  event_date: string;
  image_alt: string;
  title_tl: string;
  body_tl: string;
  status: 'published' | 'draft';
  image: string | null | undefined;
  preview: string | null;
  share_facebook: boolean;
  shared: boolean;
}

const blank = (shareDefault: boolean): Draft => ({
  id: null,
  kind: 'project',
  title: '',
  body: '',
  place: '',
  event_date: '',
  image_alt: '',
  title_tl: '',
  body_tl: '',
  status: 'published',
  image: undefined,
  preview: null,
  share_facebook: shareDefault,
  shared: false,
});

const fromPost = (p: NewsroomPost): Draft => ({
  id: p.id,
  kind: p.kind,
  title: p.title,
  body: p.body,
  place: p.place || '',
  event_date: p.event_date || '',
  image_alt: p.image_alt || '',
  title_tl: p.title_tl || '',
  body_tl: p.body_tl || '',
  status: p.status,
  image: undefined,
  preview: postImageSrc(p),
  share_facebook: false,
  shared: Boolean(p.facebook_post_id),
});

const shrinkPhoto = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      URL.revokeObjectURL(url);
      if (!ctx) return reject(new Error('Your browser could not process this photo.'));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file is not a photo we can read. Use a JPG, PNG or WebP image.'));
    };
    img.src = url;
  });

const field = 'w-full rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--brand)] focus:shadow-[var(--focus-ring)]';
const labelCls = 'block text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)] mb-1';

export const NewsroomAdminPage: React.FC = () => {
  const [posts, setPosts] = useState<NewsroomPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [fbEnabled, setFbEnabled] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const load = async () => {
    try {
      const res = await getAllNewsroomPosts();
      setPosts(res.data.data);
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not load the newsroom posts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    Promise.allSettled([getAllNewsroomPosts(), getFacebookStatus()]).then(([p, fb]) => {
      if (!alive) return;
      if (p.status === 'fulfilled') setPosts(p.value.data.data);
      else toast.error(serverMessage(p.reason) || 'Could not load the newsroom posts.');
      if (fb.status === 'fulfilled') setFbEnabled(Boolean(fb.value.data.enabled));
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const openDraft = (d: Draft) => {
    setDraft(d);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = await shrinkPhoto(file);
      setDraft((d) => (d ? { ...d, image: data, preview: data } : d));
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const input: PostInput = {
      kind: draft.kind,
      title: draft.title,
      body: draft.body,
      place: draft.place,
      event_date: draft.event_date,
      image_alt: draft.image_alt,
      title_tl: draft.title_tl,
      body_tl: draft.body_tl,
      status: draft.status,
      share_facebook: fbEnabled && draft.status === 'published' && !draft.shared && draft.share_facebook,
      ...(draft.image !== undefined ? { image: draft.image } : {}),
    };
    setSaving(true);
    try {
      const res = draft.id ? await updateNewsroomPost(draft.id, input) : await createNewsroomPost(input);
      const saved = res.data.data;
      if (input.share_facebook && saved.facebook_error) {
        toast.warning(`Saved, but Facebook did not accept it: ${saved.facebook_error}`, { duration: 10000 });
      } else if (input.share_facebook && saved.facebook_post_id) {
        toast.success(draft.id ? 'Post updated and shared on Facebook.' : 'Post published and shared on Facebook.');
      } else {
        toast.success(saved.status === 'draft' ? 'Draft saved.' : draft.id ? 'Post updated.' : 'Post published to the Newsroom.');
      }
      setDraft(null);
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not save the post.', { duration: 8000 });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: NewsroomPost) => {
    if (!window.confirm(`Delete "${p.title}" from the Newsroom? This cannot be undone. Posts already on Facebook stay there.`)) return;
    setBusyId(p.id);
    try {
      await deleteNewsroomPost(p.id);
      toast.success('Post deleted.');
      if (draft?.id === p.id) setDraft(null);
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not delete the post.');
    } finally {
      setBusyId(null);
    }
  };

  const share = async (p: NewsroomPost) => {
    setBusyId(p.id);
    try {
      const res = await shareNewsroomPost(p.id);
      if (res.data.data.facebook_post_id) toast.success('Shared on Facebook.');
      else toast.warning(`Facebook did not accept it: ${res.data.data.facebook_error || 'unknown error'}`, { duration: 10000 });
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not share the post.');
    } finally {
      setBusyId(null);
    }
  };

  const canShare = fbEnabled && draft !== null && draft.status === 'published' && !draft.shared;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5"><Newspaper className="h-3.5 w-3.5" /> Outreach</span>}
        title="Newsroom posts"
        description="Post projects, events, wins and system updates to the public Newsroom. Project photos also appear in the moving photo strip on the home page. Announcements are still sent from Messages."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/newsroom" target="_blank" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] px-3 py-2">
              View Newsroom <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => openDraft(blank(fbEnabled))}>
              New post
            </Button>
          </div>
        }
      />

      {!fbEnabled && !loading && (
        <div className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-3 text-sm text-[var(--ink-soft)]">
          Facebook posting is not set up yet, so posts stay on the website only. Once the system administrator connects the office Facebook Page, an "Also post to Facebook" option appears here.
        </div>
      )}

      {draft && (
        <form ref={formRef} onSubmit={save} className="scroll-mt-24 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="m-0 font-heading text-lg font-bold text-[var(--heading)]">{draft.id ? 'Edit post' : 'New post'}</h2>
            <button type="button" onClick={() => setDraft(null)} aria-label="Close the form" className="h-8 w-8 grid place-items-center rounded-full text-[var(--ink-soft)] hover:bg-[var(--surface-2)] cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div role="radiogroup" aria-label="Kind of post" className="grid gap-2 sm:grid-cols-3">
            {KINDS.map((k) => (
              <label
                key={k.id}
                className={`cursor-pointer rounded-[var(--gs-radius)] border p-3 ${draft.kind === k.id ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-[var(--line)] hover:border-[var(--brand)]'}`}
              >
                <input type="radio" name="kind" value={k.id} checked={draft.kind === k.id} onChange={() => set('kind', k.id)} className="sr-only" />
                <span className="block text-sm font-bold text-[var(--heading)]">{k.label}</span>
                <span className="block text-xs text-[var(--ink-soft)]">{k.hint}</span>
              </label>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
            <div className="space-y-3">
              <div>
                <label htmlFor="np-title" className={labelCls}>Title</label>
                <input id="np-title" required maxLength={200} value={draft.title} onChange={(e) => set('title', e.target.value)} className={field} placeholder="e.g. Campus information session at TIP QC" />
              </div>
              <div>
                <label htmlFor="np-body" className={labelCls}>What happened</label>
                <textarea id="np-body" required maxLength={4000} rows={5} value={draft.body} onChange={(e) => set('body', e.target.value)} className={field} placeholder="A few sentences for the public." />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="np-place" className={labelCls}>Place (optional)</label>
                  <input id="np-place" maxLength={200} value={draft.place} onChange={(e) => set('place', e.target.value)} className={field} placeholder="e.g. Quezon City Hall" />
                </div>
                <div>
                  <label htmlFor="np-date" className={labelCls}>Date (optional)</label>
                  <input id="np-date" type="date" value={draft.event_date} onChange={(e) => set('event_date', e.target.value)} className={field} />
                </div>
              </div>
              <details className="rounded-[var(--gs-radius)] border border-[var(--line)] p-3">
                <summary className="cursor-pointer text-sm font-bold text-[var(--heading)]">Tagalog version (optional)</summary>
                <p className="m-0 mt-1 text-xs text-[var(--ink-soft)]">Shown when visitors switch the site to Tagalog. If left empty, they see the English text.</p>
                <div className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="np-title-tl" className={labelCls}>Pamagat</label>
                    <input id="np-title-tl" maxLength={200} value={draft.title_tl} onChange={(e) => set('title_tl', e.target.value)} className={field} />
                  </div>
                  <div>
                    <label htmlFor="np-body-tl" className={labelCls}>Nilalaman</label>
                    <textarea id="np-body-tl" maxLength={4000} rows={4} value={draft.body_tl} onChange={(e) => set('body_tl', e.target.value)} className={field} />
                  </div>
                </div>
              </details>
            </div>

            <div className="space-y-2">
              <span className={labelCls}>Photo {draft.kind === 'project' ? '(recommended)' : '(optional)'}</span>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--gs-radius)] border border-dashed border-[var(--line)] bg-[var(--surface-2)]">
                {draft.preview ? (
                  <img src={draft.preview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full grid place-items-center text-[var(--ink-soft)] text-xs">No photo</div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-[var(--gs-radius)] border border-[var(--line)] px-3 py-1.5 text-sm font-bold text-[var(--ink)] hover:border-[var(--brand)]">
                  <ImagePlus className="h-4 w-4" /> {draft.preview ? 'Change photo' : 'Add photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                {draft.preview && (
                  <button type="button" onClick={() => setDraft((d) => (d ? { ...d, image: null, preview: null } : d))} className="text-sm font-bold text-[var(--danger)] px-2 cursor-pointer">
                    Remove
                  </button>
                )}
              </div>
              {draft.preview && (
                <div>
                  <label htmlFor="np-alt" className={labelCls}>Describe the photo</label>
                  <input id="np-alt" maxLength={300} value={draft.image_alt} onChange={(e) => set('image_alt', e.target.value)} className={field} placeholder="For screen readers, e.g. Students at the help desk" />
                </div>
              )}
              <p className="m-0 text-xs text-[var(--ink-soft)]">Large photos are shrunk to 1600px before upload. Blur faces of minors if needed before posting.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--line)] pt-4">
            <label className="inline-flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
              <input type="checkbox" checked={draft.status === 'published'} onChange={(e) => set('status', e.target.checked ? 'published' : 'draft')} />
              Publish on the Newsroom now
            </label>
            {canShare && (
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] cursor-pointer">
                <input type="checkbox" checked={draft.share_facebook} onChange={(e) => set('share_facebook', e.target.checked)} />
                Also post to the office Facebook Page
              </label>
            )}
            {fbEnabled && draft.shared && <span className="text-xs text-[var(--ink-soft)]">Already on Facebook. Edits here do not change the Facebook post.</span>}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)} disabled={saving}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving…' : draft.status === 'draft' ? 'Save draft' : draft.id ? 'Save changes' : 'Publish'}
              </Button>
            </div>
          </div>
        </form>
      )}

      <section className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-3">
          <h2 className="m-0 text-sm font-bold uppercase tracking-wider text-[var(--ink-soft)]">All posts ({posts.length})</h2>
          <Button variant="outline" size="sm" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={load}>Refresh</Button>
        </div>
        {loading ? (
          <div className="py-10 text-center text-sm text-[var(--ink-soft)]">Loading…</div>
        ) : posts.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--ink-soft)]">No posts yet. Press New post to add the first one.</div>
        ) : (
          <ul className="m-0 p-0 list-none divide-y divide-[var(--line-soft)]">
            {posts.map((p) => {
              const src = postImageSrc(p);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-3">
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded bg-[var(--surface-2)]">
                    {src && <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--heading)] truncate">{p.title}</span>
                      <Badge variant="secondary" size="sm">{KIND_LABEL[p.kind]}</Badge>
                      {p.status === 'draft' && <Badge variant="warning" size="sm">Draft</Badge>}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-[var(--ink-soft)]">
                      {p.event_date && <span>{p.event_date}</span>}
                      {p.place && <span className="truncate max-w-[20rem]">{p.place}</span>}
                      {p.facebook_post_id ? (
                        <span className="font-semibold text-[var(--ok)]">On Facebook</span>
                      ) : p.facebook_error ? (
                        <span className="font-semibold text-[var(--danger)]" title={p.facebook_error}>Facebook failed</span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {fbEnabled && p.status === 'published' && !p.facebook_post_id && (
                      <Button size="sm" variant="outline" disabled={busyId === p.id} onClick={() => share(p)}>
                        {p.facebook_error ? 'Retry Facebook' : 'Post to Facebook'}
                      </Button>
                    )}
                    <Button size="sm" variant="outline" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openDraft(fromPost(p))}>Edit</Button>
                    <Button size="sm" variant="outline" leftIcon={<Trash2 className="h-3.5 w-3.5" />} disabled={busyId === p.id} onClick={() => remove(p)} aria-label={`Delete ${p.title}`}>
                      Delete
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

export default NewsroomAdminPage;
