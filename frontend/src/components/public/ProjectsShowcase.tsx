import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getNewsroomPosts, postImageSrc, type NewsroomPost } from '../../api/newsroom';
import { NewsroomViewer } from './NewsroomViewer';
import { FALLBACK_PROJECTS, postTitle, type Lang } from './newsroomShared';

export function ProjectsShowcase() {
  const { isTagalog } = useLanguage();
  const L: Lang = (en, tl) => (isTagalog ? tl : en);
  const [posts, setPosts] = useState<NewsroomPost[]>(FALLBACK_PROJECTS);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    getNewsroomPosts('project')
      .then((res) => {
        const withPhotos = res.data.data.filter((p) => postImageSrc(p));
        if (alive && withPhotos.length) setPosts(withPhotos.slice(0, 12));
      })
      .catch((err) => console.warn('[ProjectsShowcase] using built-in photos', err?.message));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <div className="projects-marquee" aria-label={L('EduScholar activity photos', 'Mga larawan ng aktibidad ng EduScholar')} role="region">
        <ul className="projects-marquee-track">
          {[0, 1, 2].map((copy) =>
            posts.map((post, i) => (
              <li key={`${copy}-${post.id}`} className="projects-marquee-item" aria-hidden={copy > 0 ? true : undefined}>
                <button
                  type="button"
                  tabIndex={copy > 0 ? -1 : undefined}
                  onClick={() => setOpen(i)}
                  className="group relative block h-full w-full overflow-hidden rounded-none border border-[var(--line)] bg-black text-left cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
                  aria-label={`${postTitle(post, isTagalog)}. ${L('Open photo', 'Buksan ang larawan')}`}
                >
                  <img
                    src={postImageSrc(post) || ''}
                    alt={copy > 0 ? '' : post.image_alt || ''}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pb-3 pt-12 text-white">
                    <span className="block font-heading text-sm font-bold leading-snug sm:text-base">{postTitle(post, isTagalog)}</span>
                    {post.place && (
                      <span className="mt-0.5 flex items-center gap-1 text-[0.72rem] text-white/80">
                        <MapPin size={12} aria-hidden="true" /> <span className="truncate">{post.place}</span>
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
      <NewsroomViewer posts={posts} index={open} onChange={setOpen} />
    </>
  );
}
