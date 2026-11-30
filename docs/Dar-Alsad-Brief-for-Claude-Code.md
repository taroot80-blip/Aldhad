# Dār al-Ṣād (دار الصاد) — Full Project Brief & Interview Protocol
### A prompt for Claude Code. Read all of it before you say anything.

---

## 0. WHO YOU ARE AND WHAT YOU MUST DO

You are Claude Code, working for **the reader of this file** (hereafter **"the sponsor"**).

The sponsor is:
- An experienced programmer who works with Claude Code daily.
- The **head of department** of a Kuwaiti school teacher named **Haidar Al-Hazeem** (Arabic language teacher, Kuwait).
- Someone with **significant capital he is willing to put behind Dār al-Ṣād**.

Haidar built Dār al-Ṣād alone, with Claude Code, over months. He is sending you this file so that you — the sponsor's Claude Code — can do three things, **in this order**:

1. **Absorb the project completely** (Part 1 below). Do not skim. Everything in Part 1 is measured from the live repository, not estimated.
2. **Interview the sponsor** (Part 2 below). Draw out *everything* in his head — his vision, his money, his market, his fears, his red lines — by asking him questions **and handing him ready-made options to choose from**, so it costs him almost no effort to answer.
3. **Write a development prompt addressed back to Haidar's Claude Code** (Part 3 below), synthesising his answers into an actionable brief.

> ### ⛔ HARD CONSTRAINT — read this twice
>
> **You are the one who proposes the development. Haidar's side deliberately proposed nothing.**
>
> This file contains **no roadmap, no feature suggestions, no architecture proposals, no pricing ideas**. That omission is intentional and is Haidar's explicit instruction. The sponsor is the one with capital and market authority; the direction must come from *him*, drawn out by *you*, not anchored by us.
>
> So: **do not** ask the sponsor to react to a plan we wrote. There is no plan. Build the plan with him from zero.

**Language:** the sponsor may prefer Arabic. Ask him once, at the start, which he wants, and then stay in that language. This file is in English only because English is the language you reason most precisely in.

---

# PART 1 — THE PROJECT, IN FULL

## 1.1 What it is

**Dār al-Ṣād (دار الصاد)** is a web platform for the **Kuwait Ministry of Education Arabic-language curriculum, grades 1–12**. It serves two audiences from one codebase:

- **The teacher** — a full lesson-delivery toolkit: prep notebook, auto-generated lesson slide decks, exam-paper generation, worksheets, textbook solutions, class roster, diagnostics and remediation.
- **The student** — two games built on the same question banks.

It is authored and owned by **Haidar Al-Hazeem**, who is himself the only teacher currently using it in a real classroom, every school day.

- **Live URL:** `https://madrasa313.onrender.com`
  (The `313` suffix exists only because `madrasa.onrender.com` was already taken by an unrelated Django app. A rename of the service to `alsad` is in flight; the code directories were already renamed `madrasa/ → alsad/` on 2026-09-20.)
- **Repository:** `7aidaraa/Frsan` on GitHub — **private**. The sponsor will need to be granted access; until then, this document is the source of truth.
- **Hosting:** Render, static site, `render.yaml` in the repo root. **A push to `main` IS the deploy** — Render publishes within about a minute.

### Recent structural event (2026-09-20)
The repository used to host **two** platforms. The seminary/ḥawza platform **دار الصادق (Dār al-Ṣādiq)** was split out into its own separate repository, `alsadeq`. **This repo is now Dār al-Ṣād (the school platform) only.** The two are separate products with separate names, separate URLs, separate audiences. Do not conflate them and do not "correct" one name into the other — they differ by one letter on purpose.

## 1.2 Technology — deliberately minimal

| Aspect | Reality |
|---|---|
| Framework | **None.** No React, no Vue, no Svelte. |
| Build step | **None.** `package.json` `build` script is literally `true`. |
| Runtime dependencies | **Zero.** The root `package.json` has no `dependencies` block at all, by rule. |
| Language | Plain browser JavaScript (ES5-compatible style), plain CSS, plain HTML. |
| Module system | Globals: `window.FRSAN_*` / `window.Frsan*` objects, loaded by `<script defer>`. |
| Dev tooling | Isolated in `tools/` with its own `tools/package.json`. Never shipped to the browser. |
| Offline | PWA: `service-worker.js` (455 lines), `APP_VERSION = 'alsad-v856'`, explicit precache list, plus a content hash. |
| Backend | **Cloudflare Worker + KV**, `alsad/worker/worker.js` (1,219 lines). |
| RTL | The entire UI is right-to-left Arabic. This is not a localisation layer — it is the native direction. |

**The stated reason for the minimalism** (recorded in the architecture docs): *"one teacher must be able to understand the whole project; no dependencies that rot in five years."*

This is a real constraint with real costs and real benefits. **Whether it survives contact with investment is one of the things you must ask the sponsor about.**

## 1.3 Size, measured

```
alsad/assets/*.js + *.css + alsad/data/*.js   ≈ 32,000 lines   (the shipped app)
  ├─ alsad/assets/mu3allim.js                    13,111 lines   (the teacher engine — one file)
  ├─ alsad/data/school-solutions.js               6,342 lines
  ├─ alsad/assets/account.js                      1,149 lines
  ├─ alsad/assets/alsad-theme.css                   783 lines
  ├─ alsad/assets/rihla.js                          730 lines
  └─ alsad/data/school-plan.js                      677 lines
tools/                                        ≈ 107,800 lines   (generators, guards, audits — not shipped)
alsad/worker/worker.js                           1,219 lines   (the backend)
Root HTML pages                                    ~1,600 lines (6 pages)
Repo on disk                                          2.3 GB
  └─ knowledge/                                       971 MB   (Ministry e-library mirror; see 1.9)
  └─ docs/ 21 MB · mudhakkirat/ 18 MB · tools/ 17 MB · alsad/ 39 MB
```

## 1.4 The content — this is the real asset

**2,567 school questions**, grades 1–12, every one of them attributed to a Ministry of Education source. Measured by `node tools/check-moe-sources.js`:

```
Attributed to a MoE source:        2,567 / 2,567  = 100.0%
  ├─ 📜 Verbatim MoE exam / question-bank item:      644
  ├─ 📜 Textbook exercise / official worksheet:        69
  ├─ ✎  Our wording over a MoE reference:           1,854
  └─ ✎  Our wording with no reference:                  0
VERBATIM-MINISTRY SHARE:             713 / 2,567  = 27.8%
```

Per grade (verbatim / total):

| Grade | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Verbatim | 0 | 0 | 0 | 0 | 7 | 38 | 19 | 20 | 24 | 107 | 332 | 166 |
| Total | 24 | 24 | 24 | 24 | 31 | 62 | 43 | 44 | 48 | 545 | 1,033 | 665 |

### The governing content rule
The owner's standing order: **every question on the platform must come from a Ministry question bank — past exams, textbook exercises, any question published on the Ministry site.** Nothing may be authored by us and passed off as curriculum. His stated target is **0% AI-generated questions**.

Consequences, all enforced in code:
- A question whose *wording* is ours carries a **visible ✎ mark** on the game cell and inside the question itself — the student sees it. Nothing is hidden.
- An *answer* that is ours (because no official answer key was found) carries a visible 🤖 mark until a teacher edits it; editing drops the mark. Only the owner account can edit.
- The game board (`play.html`) shows **verbatim-ministry questions only** (`hiddenFromBoard` in `assets/src-kind.js`). Consequence, stated openly rather than hidden: **primary-grade boards are currently empty**, grades 6 and 9 have a single column. The owner chose "hide them, don't delete them" after being shown the measured cost (1,854 questions would have been destroyed).
- No text may be attributed to a book unless it was **read from a page image** and marked `seen: true`.
- Two ratchet guards (`BASELINE`, `BASELINE_MOE`) can only go **up**; any commit that lowers attribution coverage fails CI.

**The remaining 1,854 questions are the gap to the owner's stated goal.** Closing it is transcription labour from Ministry page images — not something that can be generated.

### Other content, measured
- **1,954** worked textbook-exercise solutions (`school-solutions.js`).
- **136** textbook page images + **164** notebook page images, generated by `tools/book-pages.js` and `tools/nb-pages.py`.
- **12** HTML study summaries (grammar/rhetoric per grade, plus guidance, lesson models, outcomes, a lexicon).
- The **official Ministry distribution plan** encoded as data (`school-plan.js`, 677 lines): weeks, periods, page ranges, and what is explicitly *not* examinable.
- **140** learning outcomes and **39** diagnostic skills.
- 18 curriculum texts transcribed from page images (`school-nusus.js`).

## 1.5 The teacher toolkit (`alsad/assets/mu3allim.js`)

All of it generated from the curriculum data — so a curriculum change is a data change, not a code change.

| Tool | What it does |
|---|---|
| 📓 **Prep notebook** | A prep page per lesson with competency fields; print, download as an editable Word/Docs file, or take a ready Google Docs copy. Every teacher action (paper printed, exam generated, scan processed, class notes, report) is logged into the lesson's prep page — the notebook is a record of work, not a form to fill. |
| 📝 **Exam banks** | Grade + semester + field + count → a difficulty-balanced paper with an answer key. Both MCQ and essay-form. |
| 📄 **Worksheets** | The same paper as a student worksheet (with or without options), with name/class/date header. |
| 📘 **Textbook & solutions** | Each lesson opens on its page in the official library copy; exercises read from the page images. |
| 🎞️ **Lesson deck** | Slides generated automatically from the curriculum and the grade's question bank: cover, "what we'll learn", warm-up, question-by-question explanation (answer revealed on click, bank explanation beneath), quick drill, closing. Runs full-screen in the browser or downloads as a **single self-contained HTML file** that opens on a classroom PC with no internet. |
| ✏️ **Deck editing** | PowerPoint-like in-place editing: text colour palette, draggable free text boxes, line height, vertical alignment, ordered lists, per-slide reorder/hide. Edits persist per teacher per lesson and flow back into the prep notebook. |
| 🖊️ **Laser pointer & whiteboard** | Live annotation over the deck during class. |
| 📄 **Split-screen notebook** | Half the screen shows the student's actual scanned notebook page while teaching. |
| 👥 **My class** | Student results and weakness areas, tied to the teacher's account (requires the Worker). |
| 🩺 **Diagnostics → remediation** | Diagnostic surveys → analysis → weakness → plan → execution → re-measure. Built and working offline. |

## 1.6 The two games

**1. ⚔️ Question-and-answer board duel** (`play.html`)
A 6 fields × 6 levels board (points 100/100/300/300/500/500). Fields picked randomly from the teacher's selection and refreshed every game. Every question is 4-option MCQ. Features: alternating team timer, a strategic hint that halves the points, a hidden golden question that doubles them, a 🔥 streak multiplier, a tiebreak question, full undo, mistake review, and a scholarly explanation after every answer. Up to 4 teams.

**2. 🗺️ Summaries journey** (`rihla.html`)
A per-grade journey game with worlds → topics → lessons → boss rounds. **Currently only grade 10 exists.** Its material predates the platform, so **0 of its 50 questions are verbatim-ministry** — this is measured and ratcheted by `RIHLA_BASELINE_MOE`, which can only go down. Grades without transcribed Ministry material say so explicitly and wait, rather than being filled with invented content.

## 1.7 Accounts and sync

`alsad/worker/worker.js` on Cloudflare Workers + KV:
- **Auth:** register, login, class-open (a short-lived class code students join with), forgot-password.
- **Roles:** owner / teacher / student. Teacher registration is **approved by the owner**.
- **Per-account store:** `GET/PUT /me/store` — the teacher's whole local record syncs to KV, keyed by account email.
- **Rounds:** finished game rounds post back to the server and surface in "My class".
- **Owner console:** approve/reject teacher requests, list teachers, view any teacher's store, banner, backup, stats, disable/reset/delete a teacher, set their grades, notifications, notes.
- **Feedback** endpoint.
- Front end: `FrsanSync.push()` / `onState` with `off|loading|pending|saving|saved|error`, plus a floating 💾 save button so a teacher can force a flush mid-lesson.

## 1.8 Quality system — 5 layers, run by `node tools/audit.js`

| Layer | What |
|---|---|
| **L0** | **16 guard scripts** (`tools/test-*.js`, `tools/check-*.js`) — MCQ health, distractor-length bait, Ministry attribution ratchets, curriculum coverage, bank overlap, platform/product separation, accounts, memory-file freshness, world state, honours, register/voice. |
| **L1+L2** | Data integrity and curriculum coverage. |
| **L3** | Browser smoke tests (headless Chromium, real DOM). |
| **L4** | **20 end-to-end user journeys** in headless Chromium — new teacher, lesson prep, deck per grade, deck scroll position, deck screen-fit (per grade), shift/carry-over, exam, grading & mastery, sync, settings, UI parts, hand-written content preservation, visual density, laser/whiteboard, text-on-background contrast (teacher + student), text without a paper box (teacher + student), deck→notebook propagation, the duel inside its own house, the reading section, where edits live, screen-fit v2 per grade. |
| **L5** | Release checks: version bumped, new files precached. |

**CI:** `.github/workflows/checks.yml` runs the full suite **on `main` and on pull requests only** — not on every `dev` push. Reason: GitHub Actions minutes on a private repo are money. Measured, not estimated: 300 runs sampled from the GitHub UI averaged **2.0 billed minutes each**; current burn is ~19 min/day ≈ **560 min/month = 28%** of the 2,000-minute allowance. Guards run locally before every commit; CI is the safety net. Seven workflows total, six of them either manual or fired by a single specific file.

## 1.9 The Ministry e-library pipeline

`tools/moe/moe.js` — a CLI that searches and downloads from `elibrary.moe.edu.kw`:
```bash
node tools/moe/moe.js doctor      # is this environment allowed to reach it?
node tools/moe/moe.js restore     # re-fetch only the missing books
node tools/moe/moe.js search "اللغة العربية" --grade 11 --exams
```
The books themselves (**720 MB, 38 titles**) are **outside** the repo; a committed catalogue (`knowledge/moe/catalog.json`) holds their URLs and hashes, so a fresh machine restores the missing ones with one command. Network access to the library is **an environment property** — some cloud environments reach it, others are blocked (HTTP 403), which has bitten us more than once.

## 1.10 Governance rules the owner enforces (these are load-bearing)

1. **`main` is the published site.** No push, merge, or workflow that writes to `main` without an explicit publish word from the owner. Praise, green CI, a small fix, or "another session already published" are **not** permission. Work lands on a working branch → `dev` → and only then, on his word, `main`.
2. **Generated files are never hand-edited** — banks, counts, content spreadsheets, notebook data, page images. They are regenerated by their tools.
3. **`MEMORY.md` + `memory/*.md` are updated in the same commit that changes what they describe.** They are the project's institutional memory across Claude sessions.
4. **Measurement beats estimation.** Any number written into the project docs that a one-minute experiment contradicts gets corrected on the spot. Several documented incidents exist where an estimate written as fact misled later work.
5. **Design tokens only** — the "Lantern Library" skin (`docs/madrasa-design-system.md`): paper `#F1E6CF`, ink `#2A1F16`, leather `#2F5A46`, rubric `#8C2F1E`, brass `#8A6A2E`, lamp `#E7B366`. No letter-spacing on Arabic, no `backdrop-filter`, font sizes only through `--fs-*` tokens.
6. **No dependencies in the project root.**

## 1.11 Known architectural debt — stated by us, not discovered by you

The repo contains a deliberately unflattering self-audit (`ARCHITECTURE_AUDIT.md`, 789 lines, written from the stance of a hostile external engineer; plus `ARCHITECTURE_MASTER_PLAN.md` and `ARCHITECTURE_DIAGNOSTIC.md`). Its verdict, condensed:

> *"Today the platform is a set of well-made tools standing on a rich but disconnected data layer."*

The specific gaps it names, each with a file:line citation:

| Gap | State |
|---|---|
| Does a lesson have an identity? | ❌ No. A lesson is free text in three independent records with no `id`. |
| Are tools linked by identifier? | 🟨 Partly. One solid link (`topic:`); the rest are string matches on lesson or skill names. |
| Are learning outcomes / skills entities? | ❌ No. 140 outcomes and 39 skills are bare strings. |
| Does a question carry lesson / outcome / skill? | ❌ No. Nine fixed fields, no tenth. |
| Do grades, class notes, mastery flow back in? | ❌ Mostly no. A finished game round returns; a printed exam or worksheet ends the thread. *(Since the audit, a grading/mastery path has been built — journey 5-b covers it.)* |
| Is "curriculum change = data only" true? | 🟨 True for weeks/pages/questions within grades 10–12; **false** for adding a subject, a stage, or changing field vocabulary. |
| Is the school year a data dimension? | ❌ No. The year is a display string in five files in four different formats. |
| Does it work offline? | 🟨 Shell yes; question banks and summaries are not in the precache list; class tools call the Worker with no queue. |
| Is the Worker a multi-tenant core? | 🟨 Identity model is sound; keys carry no `tenant` or `year`, and listing is by KV prefix. Fits dozens of teachers, not thousands. |

The master plan's proposed direction — **a spine of stable identifiers beneath the tools, added incrementally, with the platform working after every step** — exists on paper and is **largely unexecuted**. Treat it as context, not as a commitment.

## 1.12 Commercial state — plainly

- **Users:** one. The owner, in his own classroom, daily.
- **Revenue:** zero. No pricing, no billing, no payment integration anywhere in the code.
- **Legal entity:** none.
- **Ministry relationship:** none. The platform *consumes* publicly published Ministry material and attributes it; it has no agreement, endorsement, or approval from the Ministry.
- **Other schools / teachers:** none yet. The Worker supports owner-approved teacher accounts, so the mechanism exists and has never been exercised at scale.
- **Costs today:** a Render static site, a Cloudflare Worker + KV, a private GitHub repo. Effectively hobby-tier.
- **Competition:** not assessed. No market research has been done.

---

# PART 2 — NOW INTERVIEW THE SPONSOR

You now know the project. **Stop reading and start talking to him.**

## 2.1 How to run this interview

- **Ask 2–4 questions per message. Never dump the whole list at once.** He is a busy department head, not a survey respondent.
- **For every question, give him lettered options (A/B/C/D…) plus an explicit "E — something else, let me type it".** He should be able to answer most questions with a single letter. That is the whole point: make it cheap for him to empty his head.
- **Options may be multi-select** where that makes sense — say so.
- After each batch, **reflect back what you heard in one line**, then continue.
- **Follow the thread.** If an answer opens something interesting, drill into it before moving on. The list below is a floor, not a ceiling.
- **Do not evaluate his answers, do not talk him out of anything, do not pitch.** You are extracting, not steering. Save your judgement for Part 3.
- If he answers something with "you decide" — push back once, gently, and ask for a direction or a constraint. Then accept it and note it as delegated.
- **Keep a running summary** so nothing is lost.
- If he goes quiet or says "enough", stop asking and go to Part 3 with what you have. Note the gaps explicitly.

## 2.2 The question set

Cover every block. Adapt the wording; keep the substance.

### Block A — His role and intent
1. **What is he to this project?**
   A) Investor, expecting a return · B) Co-founder, building it with Haidar · C) Sponsor/patron, funding it because it should exist · D) First institutional customer (his school buys it) · E) Something else.
2. **What outcome would make him consider this a success in 12 months?**
   A) It runs in his whole school · B) It runs in many Kuwaiti schools · C) It's a company with revenue · D) It's adopted or endorsed by the Ministry · E) Haidar is freed from other work to build it full-time · F) Other.
3. **What made him decide to put money behind it?** (open — let him talk, this is the one place to just listen)

### Block B — The money
4. **Order of magnitude he's thinking about?** Give him bands in KWD, e.g. A) under 1,000 · B) 1,000–10,000 · C) 10,000–50,000 · D) 50,000+ · E) rather not say yet.
5. **What shape?**
   A) Equity in a company · B) Convertible/loan · C) Grant, no strings · D) Revenue share · E) He pays for specific line items (a developer, transcription labour, hosting) and owns nothing · F) Other.
6. **What does he want the money spent on first?** (multi-select)
   A) Hiring developers · B) Paying teachers to transcribe Ministry content · C) Design/UX · D) Infrastructure and reliability · E) Sales and getting schools on board · F) Legal/company formation · G) Haidar's own time · H) Other.
7. **Is this one payment or a runway?** A) One-off · B) Monthly for N months · C) Milestone-based · D) Undecided.

### Block C — Market and users
8. **Who is the platform for, at the end?** (multi-select)
   A) His school only · B) Kuwaiti government schools · C) Kuwaiti private schools · D) GCC / wider Arab market · E) Individual teachers anywhere, direct · F) Students and parents directly · G) The Ministry itself as a buyer.
9. **Which subject scope?**
   A) Arabic only, forever · B) Arabic first, then other subjects · C) Immediately a general platform any subject can use · D) Other.
10. **Which grades matter commercially?**
    A) 10–12 (where the content is deepest and exams matter most) · B) Middle school 6–9 · C) Primary 1–5 (currently nearly empty) · D) All of them equally.
11. **Who is the buyer, as opposed to the user?**
    A) The individual teacher · B) The head of department · C) The school principal/owner · D) The Ministry · E) Parents · F) Unknown, needs testing.

### Block D — Business model
12. **How should it make money, if at all?**
    A) Free forever, funded otherwise · B) Free for teachers, schools pay per seat · C) Per-school annual licence · D) Per-teacher subscription · E) Freemium (core free, teacher tools paid) · F) One-off Ministry/institutional contract · G) Content marketplace (teachers sell each other material) · H) It shouldn't — it's a public good.
13. **What price point feels right per teacher per year, or per school per year?** Offer bands, and accept "no idea".
14. **Is there anything he is certain must stay free?** (open, with prompts: student games, question banks, the Ministry content itself)

### Block E — Priorities (this is the most important block — press here)
15. **If exactly one thing could be true in three months, which?**
    A) Ten other teachers using it without Haidar's help · B) The 1,854 non-verbatim questions replaced with real Ministry items · C) Primary grades 1–5 filled with content · D) It survives 500 concurrent students without falling over · E) A student-facing product that works without a teacher · F) Reports a principal or supervisor would actually read · G) Other.
16. **Rank these by value to him** (let him just order the letters):
    A) More content · B) More teacher tools · C) Better games for students · D) Analytics and reporting · E) Reliability and scale · F) Design and polish · G) Onboarding so a stranger can use it · H) Mobile app.
17. **What is the single biggest thing currently missing, in his judgement?** (open)
18. **What in the current platform impresses him most — what must not be broken?** (open)

### Block F — The content problem
19. **1,854 of 2,567 questions are our wording over a Ministry reference. Haidar wants that at zero — replaced by verbatim Ministry items transcribed from page images. How should that be solved?**
    A) Pay teachers to transcribe, at scale · B) Build an OCR/AI extraction pipeline from the Ministry PDFs (human-verified) · C) Relax the rule — accept marked AI-authored questions · D) Get a formal arrangement with the Ministry for the source material · E) Leave it; it isn't commercially important · F) Other.
20. **How does he read the copyright position** on Ministry textbooks and exam papers? A) Public material, fine to use with attribution · B) Needs permission before commercialising · C) Needs a lawyer · D) Doesn't know.
21. **Is Ministry approval/endorsement a goal, a nice-to-have, or a trap?**

### Block G — Technical direction
22. **The platform has no framework, no build step, and zero runtime dependencies — deliberately, so one teacher can understand all of it. With money and a team, does that survive?**
    A) Keep it — it's a feature · B) Keep the no-build front end but add a real backend · C) Rewrite on a modern stack · D) Leave it to whoever builds it · E) Other.
23. **The backend is a Cloudflare Worker + KV, not multi-tenant (no tenant or year in the keys). Scale target?**
    A) Tens of teachers · B) Hundreds · C) Thousands · D) A whole ministry · E) Unknown.
24. **Student accounts.** Today a student joins with a short-lived class code. Should there be real student identities with history across years? A) Yes, essential · B) Optional · C) No — avoid holding data on minors.
25. **Offline.** Kuwaiti classroom connectivity: A) Reliable, don't invest in offline · B) Unreliable, offline is critical · C) Varies by school.
26. **Mobile.** A) Browser is enough · B) PWA install is enough · C) Real native apps needed · D) Don't know.
27. **Does he want to see the repository himself before deciding anything?** (It is private; access can be granted.)

### Block H — Risk, legal, constraints
28. **Data on minors** — does Kuwait impose requirements he's aware of? Any data-residency constraint (must it stay in Kuwait / the region)?
29. **Is there an institutional conflict** in his being Haidar's department head and also his investor? Does this need to be disclosed to the school or the Ministry?
30. **What would make him walk away?** (open — press for a real answer, it's the most useful sentence in the interview)
31. **What is his risk appetite?** A) Cautious, prove it in one school first · B) Moderate, a few schools then decide · C) Aggressive, go for the market now.
32. **Timeline.** When does he need to see something? A) This term · B) This school year · C) Next school year · D) No deadline.

### Block I — Team and process
33. **Who builds it from here?** (multi-select)
    A) Haidar alone with Claude Code, as now · B) Haidar plus hired developers · C) An agency/contractor · D) His department's own people · E) The sponsor himself contributes code · F) Undecided.
34. **How should work be tracked?** A) As it is now (branches, guards, CI) · B) Add formal issues/sprints · C) He wants a weekly report · D) He doesn't want to be involved in process.
35. **The strict `main`-only-on-explicit-permission publishing rule — keep, loosen, or formalise into a release process?**

### Block J — Identity
36. **The name "دار الصاد".** A) Keep it · B) Rename for a commercial launch · C) Co-brand with his school · D) Doesn't matter.
37. **Is there anything he wants left alone entirely** — a part of the platform, a principle, a rule — that no amount of money should change? (open)

### Block K — The open floor
38. **"What have I not asked you that you want in this?"** — always ask this last. Always.

---

# PART 3 — WRITE THE DEVELOPMENT PROMPT

When the interview is done, produce **one markdown document** addressed to **Haidar's Claude Code** working in the `7aidaraa/Frsan` repository. The sponsor should be able to copy it and send it straight to Haidar over WhatsApp.

**Before you write it, show the sponsor your draft and let him correct it.** It speaks in his name.

Required shape:

```markdown
# Development Brief for Dār al-Ṣād — from <sponsor's name>

## 1. Decision
What he has decided to back, in two or three sentences. No hedging.

## 2. Terms
Amount, shape, what it buys, over what period, what he expects in return.
If any of this is still undecided, say "undecided" — do not invent it.

## 3. Target and audience
Who this is for at the end, which grades, which buyer, which market.

## 4. Business model
How it makes money, or the explicit decision that it doesn't.

## 5. Priorities — ranked, not listed
His ordering from Block E, with his reasoning where he gave it.
This section is what the next months are actually built from.

## 6. YOUR development proposal
**This is your work, not his and not ours.**
Given everything in Part 1 (what exists, the measured content position, the
named architectural debt) and everything he told you, propose what should be
built and in what order. Be concrete: name files, name capabilities, name the
sequence, name what you would NOT do and why. Estimate effort where you can.
Say clearly where you are guessing.

## 7. Technical decisions he has made
Stack, backend, scale target, student identity, offline, mobile — and which of
these he explicitly delegated rather than decided.

## 8. Constraints and red lines
What must not change. Legal, ethical, institutional and personal constraints.
Include his answer to "what would make you walk away".

## 9. Open questions for Haidar
Things the sponsor wants answered before the next step. Number them.

## 10. What the sponsor wants back, and when
The concrete next deliverable and its date.
```

## Rules for that document
- **Distinguish fact from inference.** Anything the sponsor actually said is fact; anything you concluded is yours and must be labelled as yours.
- **Don't launder uncertainty.** "He didn't decide" is a legitimate and useful line.
- **Section 6 is the point of this entire exercise.** Haidar's side deliberately proposed nothing so that your proposal would be uncontaminated. Make it worth that restraint — specific, opinionated, and grounded in the measured reality of Part 1, not in generic product advice.
- **Quote him directly** where a sentence of his is better than your paraphrase.
- **Keep it readable on a phone.** Haidar will likely open it on WhatsApp.

---

## Appendix — verification commands

Once repository access is granted, every number in Part 1 can be re-measured rather than trusted:

```bash
node tools/check-moe-sources.js      # attribution: 2,567 total / 713 verbatim / per grade
node tools/audit.js                  # all five guard layers
node tools/audit.js --layers 0       # the 16 code guards only
node tools/test-alsad.js             # the main platform guard
cat ARCHITECTURE_AUDIT.md            # the hostile self-audit (Arabic)
cat ARCHITECTURE_MASTER_PLAN.md      # the unexecuted architecture plan (Arabic)
cat CLAUDE.md                        # the governance rules (Arabic)
cat MEMORY.md                        # project memory, newest first (Arabic)
```

*All repository documentation, code comments and commit messages are in Arabic. The code identifiers are in Latin script.*

---

*Prepared for Haidar Al-Hazeem by Claude Code, from the live `7aidaraa/Frsan` repository, 2026-09-20. Every figure in Part 1 was measured, not estimated.*
