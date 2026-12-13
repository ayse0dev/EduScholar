require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const DRY_RUN = process.argv.includes('--dry-run');
const INBOX_USER = process.env.SUPERVISOR_INBOX_USER || 'sv.edu2026';
const INBOX_DOMAIN = process.env.SUPERVISOR_INBOX_DOMAIN || 'gmail.com';
const DEFAULT_PASSWORD = process.env.SUPERVISOR_DEFAULT_PASSWORD || 'January10';

const STOP_WORDS = new Set(['of', 'the', 'and', 'dept', 'department', 'office', 'city', 'quezon', 'university', 'qc']);

const slugFor = (department) => {
  const words = String(department)
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w));
  return (words.slice(0, 2).join('-') || 'dept').slice(0, 40);
};

const nameFor = (department, jobs) => {
  const named = jobs.map((j) => String(j.supervisor_name || '').trim()).find((n) => n && n !== 'Department Supervisor');
  return named || `${department} Supervisor`;
};

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const host = new URL(process.env.DATABASE_URL).hostname;
  console.log(`Database host: ${host}${DRY_RUN ? ' (dry run, nothing is written)' : ''}`);

  const col = await pool.query(
    "SELECT 1 FROM information_schema.columns WHERE table_name = 'work_study_jobs' AND column_name = 'supervisor_user_id'"
  );
  if (!col.rows.length) {
    console.log('This database does not have the job supervisor field yet. Deploy the latest backend, open the live site once so it starts up, then run this again.');
    await pool.end();
    return;
  }

  const jobs = (await pool.query('SELECT id, title, department, supervisor_name, supervisor_user_id FROM work_study_jobs ORDER BY id')).rows;
  const byDept = new Map();
  for (const j of jobs) {
    const dept = String(j.department || '').trim() || 'General';
    if (!byDept.has(dept)) byDept.set(dept, []);
    byDept.get(dept).push(j);
  }

  const usedSlugs = new Set();
  for (const [dept, deptJobs] of byDept) {
    let slug = slugFor(dept);
    while (usedSlugs.has(slug)) slug = `${slug}-2`;
    usedSlugs.add(slug);
    const email = `${INBOX_USER}+${slug}@${INBOX_DOMAIN}`.toLowerCase();
    const name = nameFor(dept, deptJobs);

    let user = (await pool.query('SELECT id, name, role FROM users WHERE LOWER(email) = $1', [email])).rows[0];
    if (user && user.role !== 'supervisor') {
      console.log(`SKIP ${dept}: ${email} already belongs to a ${user.role} account.`);
      continue;
    }
    if (!user && !DRY_RUN) {
      const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
      user = (await pool.query(
        `INSERT INTO users (name, email, password, role, department, status, is_email_verified, created_at, updated_at)
         VALUES ($1, $2, $3, 'supervisor', $4, 'active', true, NOW(), NOW())
         RETURNING id, name, role`,
        [name, email, hash, dept]
      )).rows[0];
      console.log(`CREATED ${name} <${email}> for ${dept}`);
    } else if (user) {
      console.log(`EXISTS  ${user.name} <${email}> for ${dept}`);
    } else {
      console.log(`WOULD CREATE ${name} <${email}> for ${dept}`);
    }

    const unassigned = deptJobs.filter((j) => !j.supervisor_user_id);
    for (const j of unassigned) {
      if (DRY_RUN || !user) {
        console.log(`  would assign job #${j.id} ${j.title}`);
        continue;
      }
      await pool.query(
        'UPDATE work_study_jobs SET supervisor_user_id = $1, supervisor_name = $2, supervisor_email = $3, updated_at = NOW() WHERE id = $4',
        [user.id, user.name, email, j.id]
      );
      console.log(`  assigned job #${j.id} ${j.title}`);
    }
    deptJobs.filter((j) => j.supervisor_user_id).forEach((j) => console.log(`  job #${j.id} ${j.title} already has a supervisor, left as is`));
  }

  await pool.end();
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
