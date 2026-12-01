# EduScholar System Review Tracker

Review date: 2026-11-24. Scope: backend, database, treasury module (read-only review; frontend screens not browser-tested).
Status legend: `[ ]` open · `[~]` in progress · `[x]` done

---

## A. Security & access control (highest priority)

| ID | Status | Issue | Where |
|----|--------|-------|-------|
| A1 | [x] | ~~`POST /api/admin/reset-db` has no authentication~~ **Done 2026-11-24**: now requires login + `admin`/`system_admin` | `backend/routes/admin.js` |
| A2 | [x] | ~~No role checks~~ **Done**: new `requireRole()` + `ROLES` groups in `middleware/auth.js`, applied to admin, funds, applications (status/certificate/school-verification), registry, distributions (writes), scholarships/bursaries/opportunities/portal-settings/work-study-jobs (writes), work-study log approval. `system_admin` counts wherever `admin` is allowed. *Follow-up:* many read routes and tickets/documents/notifications ownership checks were not audited | `backend/middleware/auth.js`, `backend/routes/*` |
| A3 | [~] | `sync-passwords` is now admin-only (was any logged-in user). The endpoint itself still resets all demo/staff passwords to `January10` – a dev tool that should be removed before production | `backend/routes/admin.js` |
| A4 | [x] | ~~Routes with no auth~~ **Done**: `/funds` (finance roles; only `treasury`/`system_admin` approve drawdowns), `/reports` (GET any logged-in user because the student monitoring page uses it; PATCH staff), `/qcid` (login; directory staff-only), `/schools-sync` (staff; remit finance-only), `/interop` (role-guarded; `webhook` and `calamity-alert` accept an admin token or `x-interop-key` matching `INTEROP_API_KEY` in `.env`). `/partners` GET left public (school whitelist for forms). *Follow-up:* `/reports/monitoring` GET still returns all students' audit rows and fund totals to any student – scope it | `backend/routes/*` |
| A5 | [ ] | Hardcoded plaintext fallback password (`January10`) for staff emails when DB lookup fails; hardcoded default JWT secret | `authController.js:380`, `middleware/auth.js:5` |
| A6 | [~] | Testing flags in `backend/.env`: `DISABLE_OTP=true` (skips login OTP) and `ENFORCE_PROGRAM_DEADLINE=false` (seeded deadlines are already past). **Remove both before deployment** | `authController.js` login, `applicationController.js`, `backend/.env` |

## B. Workflow & process integrity

| ID | Status | Issue | Where |
|----|--------|-------|-------|
| B1 | [x] | ~~No server-side eligibility check~~ **Done 2026-11-24**: status, deadline, GWA (handles % and 1.0–5.0 scales) and slots are validated against the `scholarships` catalog; failures return HTTP 422. Skipped (left to reviewer) if the student's GWA is missing or on a different scale. *Follow-up:* level (SHS/tertiary/postgrad) not checked – no reliable student-level field yet | `applicationController.js` (`checkScholarshipEligibility`) |
| B2 | [x] | ~~Amount from request body~~ **Done**: amount, program id and program name now come from the scholarship/bursary catalog; students can no longer set an amount (unknown programs get ₱0) | `applicationController.js` |
| B3 | [~] | Slot check added at apply time (counts non-rejected applications per program, same rule the catalog uses). Award-time cap now exists (C6: awards beyond a program's slots are blocked). Still open: `applied_count` column is unused | `scholarships` table, `applicationModel.js` |
| B9 | [x] | ~~Frontend did not call the backend for bursary or work-study applications~~ **Done**: Bursaries page now submits real applications (need statement, household income, privacy consent; shows existing applications; provider/sample listings are view-only). Work-Study page has an Apply button + optional statement on job cards/details for students and shows application status per job. TypeScript and production build pass; **not yet clicked through in a browser** | `BursariesPage.tsx`, `WorkStudyPage.tsx` |
| B8 | [ ] | **Frontend does not send `programId`**; it sends `referenceId` (`?opportunity=`) and a hardcoded `amount: 15000`. Validation only triggers if that value matches a scholarship `program_code`/id. Nothing links to `/apply/scholarship` with a program code yet | `ScholarshipApplyPage.tsx:243-247` |
| B4 | [ ] | Documented 6-stage statuses (`PENDING_SCHOOL_VERIFICATION → … → DECISION_MADE`) differ from the DB CHECK constraint and code (`Under Review`, etc.); school-verification token flow not enforced | `SYSTEM_WORKFLOW.md` vs `db/schema.sql` |
| B5 | [~] | "Admin cannot override coordinator without written rationale": **enforced only in the browser** (`ApplicationReviewQueuePage.tsx`); the API itself does not check it, so it can be bypassed | `applications.js:38` |
| B6 | [x] | ~~One active application across all types~~ **Done 2026-11-24, policy revised**: programs are independent. At apply time each type only blocks a second active application of **its own type** (`CONFLICTING_TYPES` in `applicationController.js`), so a student can have a scholarship, a bursary and a work-study application at once. Double-dipping is handled at **award** time: when an admin awards a Scholarship or Bursary and the student already holds an awarded one of the other type, the status-update response carries a `doubleDippingWarning` (advisory; admin decides). The admin Review Queue now shows it as a toast (**Done 2026-11-25**); `ConditionalOffersPage` approve path not updated | `applicationController.js` |
| B7 | [x] | ~~Disbursement tracking not wired~~ **Done 2026-11-25**: real payout ledger (`disbursements`, ids `DISB-2026-0001`) with PENDING → SCHEDULED → RELEASED → RECONCILED (+ ON_HOLD / CANCELLED). **Two-person rule enforced**: the initiator (the admin who awarded it, or the officer who generated payroll) cannot approve. The existing Treasury *Payroll Authorization* buttons now drive the ledger (`Approved for Payout` = approve, `Disbursed` = release, `On-Hold`, reset to `Scheduled` cancels unpaid payouts); one payout per scholar per term; released money is never un-paid; only Treasury/admin roles can use those buttons. New screen **Treasury > Payout Ledger** (`/treasury/payouts`). 25 DB tests + 9 HTTP/notification tests pass. *Not browser-tested.* *Limits:* a scholar's payout amount is `student_registry.grant_amount` per term (no cumulative cap per school year); `school_aid_distributions` batches still stand alone | `services/disbursementService.js`, `routes/disbursements.js`, `registryController.js`, `PayoutLedgerPage.tsx` |

## C. Budget & funds

| ID | Status | Issue | Where |
|----|--------|-------|-------|
| C1 | [x] | ~~Two budget tables~~ **Done 2026-11-24**: `treasury_fund_pools` is the single source of truth. `/api/reports/monitoring` and the MCP budget tool now read it; the legacy `treasury_budgets` table is no longer seeded or read (its 15 duplicate rows remain in the local DB and can be dropped) | `reports.js`, `mcp/eduscholarMcpServer.js`, `db/seed.js` |
| C2 | [x] | ~~Pools never seeded~~ **Done**: `seedFundPools()` seeds QCSP ₱150M, SEF ₱85M, Calamity ₱25M with fixed ids + `ON CONFLICT DO NOTHING` (never overwrites spent pools); runs on fresh install and on every start for existing DBs. Missing/unknown fund now returns a clear 400/404 instead of crashing | `db/seed.js`, `config/db.js` |
| C3 | [x] | ~~Duplicate `treasury_budgets` rows~~ **Done**: that seed was removed. *Cleanup:* existing duplicates in the local DB were not deleted | `db/seed.js` |
| C4 | [x] | ~~Drawdown safeguards~~ **Done**: amount must be > 0 (no ₱1M default); amount ≤ remaining balance (row-locked transaction); forward-only workflow (Pre-Audit → Treasury Warrant → Ready → Credited, or Rejected); credit happens once; rejecting releases the committed amount; requester cannot process their own request (new `requested_by_user_id`/`approved_by_user_id` columns); `requested_by` now comes from the login, not the client; errors return proper 4xx. Verified with 17 DB tests. *Frontend follow-up:* no Reject button yet, and `BudgetPage` counts a Rejected request as pending | `fundManagementService.js`, `routes/funds.js` |
| C5 | [x] | ~~Payouts not linked to funds~~ **Done**: a payout is RELEASED only if a pool of the matching purpose has vault balance (credited drawdowns − `paid_out_amount`); release deducts it, failure says "ask Treasury to credit a drawdown". `getFundPools` now returns `paid_out_amount` and `vault_balance`. *Open:* `school_aid_distributions` (batch records) are still not linked to pools; `BudgetPage` does not show vault balance yet (the new Payout Ledger page does) | `disbursementService.js`, `fundManagementService.js` |
| C6 | [x] | ~~Slots exceeded the budget~~ **Done 2026-11-25** the way LGUs do it: budget first, slots sized to fit, extras waitlisted. (1) Scholarship slots resized by a guarded migration (only rows still at the old seeded counts, so admin edits are safe): full cohort now costs **₱217.79M** against the ₱235M scholarship budget (~7.3% reserve); e.g. QC Excel 600→251, Academic 2000→838, Economic 3500→1466. (2) **Awards are blocked** (HTTP 409, "set to Waitlisted") when a program's slots are all awarded or the pool budget would be exceeded; bursaries are capped by each bursary's `funds_available` and the bursary pool. Re-saving an already-awarded application and rejecting are never blocked. **Waitlist button added 2026-11-25** (Review Queue: button in both action panels + row quick action, a *Waitlisted* tab, violet badge; student gets an in-app notification; approving a waitlisted applicant later goes through the normal capacity check). *Follow-up:* the ₱25M calamity pool vs ₱1.05M of bursary `funds_available` mismatch is unresolved | `applicationController.js` (`checkAwardCapacity`), `config/db.js` (`migrateBudgetRealism`), `db/seed.js` |

Budget formula: **needed = Σ (grant per scholar × slots) + 5–10% reserve**. Pool remaining = total − (disbursed + committed).

## D. Bursary & work-study

| ID | Status | Issue | Where |
|----|--------|-------|-------|
| D1 | [~] | (UI now wired, see B9.) Bursary apply now validated server-side: must be `Ongoing`, deadline not passed, amount taken from the catalog. **Still open:** income tier and required documents are not checked; and the hardcoded fallback list still exists (shown view-only) | `applicationController.js`, `BursariesPage.tsx` |
| D2 | [~] | Work-study apply now validated: a valid job is required, job must be `Open`, slots not full, no duplicate application for the same job; no fixed amount (paid per hour). **Payout done 2026-11-25:** Treasury > Payout Ledger turns approved hours × job rate into one payroll payout per student (logs are tagged so they can never be paid twice; cancelling frees them) paid from a work-study pool (new seed `FUND-WORKSTUDY-2026`, ₱2,000,000 – an estimate). **Still open:** job slots are not incremented at award time; no UI to award/assign a student to a job; `workStudyModel.getJobById` returns the first hardcoded fallback job for unknown ids | `applicationController.js`, `WorkStudyPage.tsx`, `workStudyModel.js` |
| D3 | [x] | ~~Create bursary / create job routes had no role check~~ **Done** (with A2): admin-only; supervisors/staff can approve work-study logs | `routes/bursaries.js`, `routes/workStudy.js` |
| D4 | [~] | Fund pools now have a `purpose` (`scholarship` / `bursary` / `work_study`); the calamity fund is the bursary pool and awards are checked against the matching pool. Work-study pool added and payouts now deduct from the matching pool (C5). **Still open:** nothing further | `config/db.js`, `fundManagementService.js` |

## E. Data & infrastructure

| ID | Status | Issue | Where |
|----|--------|-------|-------|
| E1 | [ ] | `DATABASE_URL` points to localhost, so the app ignores `RAILWAY_DATABASE_URL`; Railway proxy currently unreachable (`ECONNRESET`) | `backend/.env`, `config/db.js` |
| E2 | [ ] | `ensureTablesForPool` re-runs seeds on every start; school seed deletes any partner school outside the 3 whitelisted | `config/db.js` |
| E3 | [ ] | `/api/reports/monitoring` returns invented defaults (100% retention, 1.62 GPA) when there is no data | `routes/reports.js` |
| E4 | [ ] | Login OTP expires in 1 minute (short for real users) | `authController.js` |
| E6 | [x] | **Legacy `work_study_jobs` table** (local DB had `spots_available`, no `job_code`/`slots_filled`) broke the work-study model, which silently showed hardcoded jobs. **Fixed**: additive, idempotent `migrateWorkStudyJobs()` in `config/db.js` (adds columns, backfills `job_code`/`slots_available`/`supervisor_name`, unique index). Applied to the local DB; will also run on Railway when reachable | `config/db.js` |
| E5 | [ ] | Test coverage: only `scripts/test_e2e_workflow.js` | `backend/scripts` |

## Suggested fix order

1. ~~**B1 + B2 + B3**~~ – server-side eligibility, catalog amount, slot checks *(done; B3 award-time part and B8 remain)*
2. ~~A1–A4~~ – auth and role checks *(done; A3 endpoint removal and read-route audit remain)*
3. ~~C1–C4~~ – single budget table, seed it, drawdown safeguards *(done; C5, C6 remain)*
4. ~~B6, B9, B7, C5~~ *(done)*; D1–D2 leftovers (bursary income tier check, award a student to a work-study job)
5. A5, A6, E1–E5 – cleanup before deployment

Last updated 2026-11-25: C6, admin warning, Waitlist button, payout ledger (B7/C5) and work-study payroll done. Also added: admin **Bursary Management** (`/admin/bursaries`) and **Work-Study Management** (`/admin/work-study`) pages (create/edit/close, applicant counts, hours approval; 21 API tests pass, not browser-tested); student pages blocked for staff; login skips OTP screen when the server says so. **`LOCAL_ONLY=true` added to `backend/.env`** (remove for deployment): `backend/index.js` loads `../.env.local`, which points `DATABASE_URL` at an online **Neon** database, so without the flag the server used Neon as its main DB (and ran the seed there once on 2026-11-25). E1 is really about that Neon/Railway setup. Next: click-test the new screens in a browser, then the pre-deployment cleanup (A5, A6, E1–E5).
