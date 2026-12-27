const KINDS = ['project', 'win', 'update'];
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

const PUBLIC_FIELDS = `id, kind, title, title_tl, body, body_tl, place, to_char(event_date, 'YYYY-MM-DD') AS event_date, image_alt, status,
  (image_data IS NOT NULL) AS has_upload, image_url, facebook_post_id, facebook_error, created_at, updated_at`;

const KIND_LABELS = { project: 'Project', win: 'Win', update: 'System update' };

const SEED_POSTS = [
  {
    image_url: '/projects/linggo-ng-kabataan-2026.jpg',
    image_alt: 'Young performers in blue costumes and youth volunteers posing under the Linggo ng Kabataan 2026 arch in front of Quezon City Hall',
    title: 'Linggo ng Kabataan 2026',
    title_tl: 'Linggo ng Kabataan 2026',
    body: 'We joined the city’s youth week at QC City Hall, meeting students and young performers and sharing how to apply for scholarships, bursaries and work-study.',
    body_tl: 'Nakiisa kami sa linggo ng kabataan sa QC City Hall, nakilala ang mga estudyante at kabataang performer, at ibinahagi kung paano mag-apply sa scholarship, bursary at work-study.',
    place: 'Quezon City Hall',
    event_date: null,
  },
  {
    image_url: '/projects/youth-certificates.jpg',
    image_alt: 'Young people on a stage holding certificates of participation',
    title: 'Recognising young participants',
    title_tl: 'Pagkilala sa mga kabataang kalahok',
    body: 'Participants of a city youth program received certificates for completing their activities.',
    body_tl: 'Tumanggap ng sertipiko ang mga kalahok ng isang youth program ng lungsod matapos ang kanilang mga aktibidad.',
    place: 'Quezon City',
    event_date: null,
  },
  {
    image_url: '/projects/tip-qc-qcydo-booth.jpg',
    image_alt: 'Students gathered around QCYDO banners, one scanning a QR code on a poster with a phone',
    title: 'QCYDO help desk booth',
    title_tl: 'Help desk booth ng QCYDO',
    body: 'Students scanned the QR code to open the portal and asked the Youth Development Office their questions in person.',
    body_tl: 'Ini-scan ng mga estudyante ang QR code para buksan ang portal at personal na nagtanong sa Youth Development Office.',
    place: 'Technological Institute of the Philippines – Quezon City',
    event_date: '2026-08-25',
  },
  {
    image_url: '/projects/tip-qc-requirements-help.jpg',
    image_alt: 'A staff member going through application papers with two students',
    title: 'One-on-one help with requirements',
    title_tl: 'Tulong sa requirements, isa-isa',
    body: 'Staff checked students’ documents with them on the spot, so their applications are complete before they submit.',
    body_tl: 'Sinuri ng staff ang mga dokumento ng estudyante kasama nila mismo, para kumpleto ang aplikasyon bago ipasa.',
    place: 'Technological Institute of the Philippines – Quezon City',
    event_date: '2026-08-25',
  },
  {
    image_url: '/projects/tip-qc-info-session.jpg',
    image_alt: 'A room full of students in school uniforms seated for an EduScholar information session at TIP Quezon City',
    title: 'Campus information session',
    title_tl: 'Information session sa kampus',
    body: 'A full room of students learned what programs are open, who qualifies and how to apply online through EduScholar.',
    body_tl: 'Isang punong silid ng estudyante ang natuto kung anong mga programa ang bukas, sino ang kwalipikado at paano mag-apply online sa EduScholar.',
    place: 'Technological Institute of the Philippines – Quezon City',
    event_date: '2026-08-25',
  },
];

const SEED_LOCK_ID = 78421093;

async function seedDefaultPosts(queryFn) {
  const { rows } = await queryFn('SELECT COUNT(*)::int AS n FROM newsroom_posts');
  if (rows[0].n > 0) return;
  for (const p of SEED_POSTS) {
    await queryFn(
      `INSERT INTO newsroom_posts (kind, title, title_tl, body, body_tl, place, event_date, image_url, image_alt, status)
       VALUES ('project', $1, $2, $3, $4, $5, $6, $7, $8, 'published')`,
      [p.title, p.title_tl, p.body, p.body_tl, p.place, p.event_date, p.image_url, p.image_alt]
    );
  }
}

async function ensureNewsroomTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS newsroom_posts (
      id SERIAL PRIMARY KEY,
      kind VARCHAR(20) NOT NULL DEFAULT 'project',
      title VARCHAR(200) NOT NULL,
      title_tl VARCHAR(200),
      body TEXT NOT NULL,
      body_tl TEXT,
      place VARCHAR(200),
      event_date DATE,
      image_data BYTEA,
      image_type VARCHAR(40),
      image_url VARCHAR(300),
      image_alt VARCHAR(300),
      status VARCHAR(20) NOT NULL DEFAULT 'published',
      created_by_user_id INTEGER,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await pool.query('CREATE INDEX IF NOT EXISTS idx_newsroom_posts_feed ON newsroom_posts(status, kind, created_at)');
  for (const table of ['newsroom_posts', 'announcements']) {
    await pool.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS facebook_post_id VARCHAR(120)`);
    await pool.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS facebook_error TEXT`);
  }
  if (typeof pool.connect === 'function') {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1)', [SEED_LOCK_ID]);
      await seedDefaultPosts((sql, params) => client.query(sql, params));
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  } else {
    await seedDefaultPosts((sql, params) => pool.query(sql, params));
  }
}

async function listPosts(pool, { kind, includeDrafts = false } = {}) {
  const where = [];
  const params = [];
  if (!includeDrafts) where.push(`status = 'published'`);
  if (kind && KINDS.includes(kind)) {
    params.push(kind);
    where.push(`kind = $${params.length}`);
  }
  const { rows } = await pool.query(
    `SELECT ${PUBLIC_FIELDS} FROM newsroom_posts
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY COALESCE(event_date, created_at::date) DESC, id DESC
     LIMIT 200`,
    params
  );
  return rows;
}

async function getPost(pool, id) {
  const { rows } = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM newsroom_posts WHERE id = $1`, [id]);
  return rows[0] || null;
}

async function getImage(pool, id) {
  const { rows } = await pool.query(
    `SELECT image_data, image_type, updated_at FROM newsroom_posts WHERE id = $1 AND status = 'published' AND image_data IS NOT NULL`,
    [id]
  );
  return rows[0] || null;
}

const text = (v, max) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s.slice(0, max) : null;
};

function parseImage(image) {
  if (image === undefined) return { keep: true };
  if (image === null) return { remove: true };
  const match = typeof image === 'string' && image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match || !IMAGE_TYPES.includes(match[1])) return { error: 'The photo must be a JPG, PNG or WebP image.' };
  const data = Buffer.from(match[2], 'base64');
  if (data.length > MAX_IMAGE_BYTES) return { error: 'The photo is too large. Please use one under 6 MB.' };
  return { data, type: match[1] };
}

function validate(body, { partial = false } = {}) {
  const out = {};
  if (!partial || body.kind !== undefined) {
    if (!KINDS.includes(body.kind)) return { error: 'Choose what kind of post this is.' };
    out.kind = body.kind;
  }
  if (!partial || body.title !== undefined) {
    out.title = text(body.title, 200);
    if (!out.title) return { error: 'Please add a title.' };
  }
  if (!partial || body.body !== undefined) {
    out.body = text(body.body, 4000);
    if (!out.body) return { error: 'Please write what the post is about.' };
  }
  for (const [key, max] of [['title_tl', 200], ['body_tl', 4000], ['place', 200], ['image_alt', 300]]) {
    if (!partial || body[key] !== undefined) out[key] = text(body[key], max);
  }
  if (!partial || body.event_date !== undefined) {
    const d = text(body.event_date, 10);
    if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { error: 'The date is not valid.' };
    out.event_date = d;
  }
  if (!partial || body.status !== undefined) {
    out.status = body.status === 'draft' ? 'draft' : 'published';
  }
  const image = parseImage(body.image);
  if (image.error) return { error: image.error };
  return { values: out, image };
}

async function createPost(pool, body, userId) {
  const v = validate(body);
  if (v.error) return v;
  const { values: f, image } = v;
  const { rows } = await pool.query(
    `INSERT INTO newsroom_posts (kind, title, title_tl, body, body_tl, place, event_date, image_alt, status, image_data, image_type, created_by_user_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING id`,
    [f.kind, f.title, f.title_tl, f.body, f.body_tl, f.place, f.event_date, f.image_alt, f.status, image.data || null, image.type || null, userId || null]
  );
  return { post: await getPost(pool, rows[0].id) };
}

async function updatePost(pool, id, body) {
  const v = validate(body, { partial: true });
  if (v.error) return v;
  const { values, image } = v;
  const sets = [];
  const params = [];
  for (const [key, value] of Object.entries(values)) {
    params.push(value);
    sets.push(`${key} = $${params.length}`);
  }
  if (image.remove) sets.push('image_data = NULL', 'image_type = NULL', 'image_url = NULL');
  if (image.data) {
    params.push(image.data);
    sets.push(`image_data = $${params.length}`);
    params.push(image.type);
    sets.push(`image_type = $${params.length}`, 'image_url = NULL');
  }
  sets.push('updated_at = NOW()');
  params.push(id);
  const res = await pool.query(`UPDATE newsroom_posts SET ${sets.join(', ')} WHERE id = $${params.length}`, params);
  if (!res.rowCount) return { notFound: true };
  return { post: await getPost(pool, id) };
}

async function deletePost(pool, id) {
  const res = await pool.query('DELETE FROM newsroom_posts WHERE id = $1', [id]);
  return res.rowCount > 0;
}

async function shareToFacebook(pool, id) {
  const facebook = require('../services/facebookService');
  const { rows } = await pool.query(
    `SELECT id, kind, title, body, place, to_char(event_date, 'FMMonth FMDD, YYYY') AS date_label, image_data, image_type, image_url, status, facebook_post_id
     FROM newsroom_posts WHERE id = $1`,
    [id]
  );
  const post = rows[0];
  if (!post) return { notFound: true };
  if (post.status !== 'published') return { error: 'Publish the post before sharing it on Facebook.' };
  if (post.facebook_post_id) return { post: await getPost(pool, id) };
  const where = [post.place, post.date_label].filter(Boolean).join(' · ');
  const message = [
    `${KIND_LABELS[post.kind] || 'News'}: ${post.title}`,
    post.body,
    where,
    `More on the EduScholar Newsroom: ${facebook.PUBLIC_APP_URL}/newsroom`,
  ].filter(Boolean).join('\n\n');
  try {
    const fbId = await facebook.publish({
      message,
      link: `${facebook.PUBLIC_APP_URL}/newsroom`,
      image: post.image_data ? { data: post.image_data, type: post.image_type } : null,
      imageUrl: post.image_data ? null : facebook.absoluteUrl(post.image_url),
    });
    await pool.query('UPDATE newsroom_posts SET facebook_post_id = $1, facebook_error = NULL WHERE id = $2', [fbId || 'posted', id]);
  } catch (err) {
    console.warn('[newsroom] Facebook share failed:', err.message);
    await pool.query('UPDATE newsroom_posts SET facebook_error = $1 WHERE id = $2', [String(err.message).slice(0, 500), id]);
  }
  return { post: await getPost(pool, id) };
}

module.exports = { KINDS, ensureNewsroomTable, shareToFacebook, listPosts, getPost, getImage, createPost, updatePost, deletePost };
