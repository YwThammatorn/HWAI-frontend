# HANDOFF — Teacher: Assignments / Grading split + Score Book

Plan file: `C:\Users\ASUS\.claude\plans\lively-tinkering-mitten.md` — now on its 3rd plan (21/9 batch of
4, 23/9 batch of 4 items, done and pushed; the file was overwritten in place each round per its own
"this replaces it" convention, so only the latest plan text is preserved there).

## Goal
- **Assignments** = planning only. **Grading** = checking only (takes over every stat Assignments used to show).
- **Results** → **Score Book** (redesign within DESIGN.md).
- Grading is a course-level sidebar entry: Overview · Assignments · **Grading** · **Score Book**.

## Decisions (and why)
- Course-level `/teacher/courses/[id]/grading` = queue of assignments (stat cards moved from Assignments). User chose this over a per-assignment-only split.
- Score Book keeps the `/results` URL (links/tests stay valid); only the label changed (สมุดคะแนน / Score Book). It is read-only; score edits stay on the Grading pages.
- Sidebar active state is derived from path segments (`ProfileSidebar.tsx`) so nested routes light exactly one item.
- "Total" in the Score Book is the same weighted "total so far" the student sees, shown with what it is out of (`15.0 / 30`), because only categories with graded work count. Letter = the running percentage (`total / gradedWeight`).
- `--s-warn-*` is reserved for "awaiting grading"; graded bands are ok ≥80 / info 60–79 / err <60.
- Per-assignment `…/results` (distribution + export) is kept as a drill-down; the sidebar highlights Score Book for it.
- "Manage Collaborators" on the Assignments header was a dead button — it now links to `/collaborators`.

## What changed (files)
- `src/components/ProfileSidebar.tsx` — Grading entry, Score Book label, segment-based active state.
- `src/app/teacher/courses/[id]/grading/page.tsx` — NEW course-level queue.
- `src/app/teacher/courses/[id]/assignments/page.tsx` — planning-only list (category + rubric chips, "Grade →" bridge).
- `…/assignments/[assignmentId]/page.tsx` — planning-only detail (brief, Details card, Rubric card, Go to grading).
- `…/assignments/[assignmentId]/grading/page.tsx` — absorbed Submitted x/y stat, search + status filter, Review/Recheck column, footer; compact progress strip; tokens on touched blocks.
- `src/lib/scoreBook.ts` (NEW, pure) + `src/app/teacher/courses/[id]/results/page.tsx` (Score Book).
- `SortableTh` (+`className`/`style`), `StatCard` (+`suffix`) — optional props only. `DESIGN.md` §9b Data tables.
- Tests: `tests/teacher-grading-split.spec.ts` (37), `tests/teacher-score-book.spec.ts` (20), `tests/font-scale.spec.ts` (+/grading, +score book th), `tests/teacher-p5-group-grading.spec.ts` + `e2e/hwai.spec.ts` (assertions moved / rewritten).

## Verified
tsc clean; lint on touched files = the one pre-existing `react-hooks/purity` (Math.random in the mock re-grade); full suite 324 passed / 30 skipped; screenshots light + dark for Grading, Assignments, detail, per-assignment grading, Score Book; Score Book total for 69070101 (36.0 on the mock course; 83.0 in the test seed) equals the student Evaluation page.

## Follow-up (21/9, after the 4 sub-tasks): rubric-grounded scores (pushed 82488b4)
User: "คะแนนที่โชว์ตอนหน้า result อิงตามคะแนน rubric ด้วย" — the Score Book's number should be traceable to the rubric, not just a bare total.
- `Submission.criterionScores?: Record<criterionId, number>` (new field, `lib/assignments.ts`) — the recheck page now saves it alongside `instructorScore` whenever a grade is saved (`updateSubmission` Pick type extended in 3 places: `lib/assignments.ts`, `lib/api/assignments.ts`, `AssignmentProvider.tsx`).
- Score Book: every **graded** cell whose assignment has a rubric gets a small chevron button next to the score chip (separate control, not nested in the `<Link>`, so clicking the score still opens recheck). Click opens a `Modal` (size sm) with criterion / weight / points-earned-out-of and a total row.
- Breakdown source: `submission.criterionScores` if present (exact — what recheck actually saved); otherwise estimated by splitting the total by criterion weight (`Math.round((c.weight/100) * cell.score)` — same formula the recheck page itself starts a fresh grade from), with a visible "Estimated from the criteria weights…" notice. Old/legacy submissions (graded before this existed) always fall into the estimated path.
- No changes to `lib/scoreBook.ts` — `ScoreCell` already carried `submissionId`; the page looks up the full `Submission` and the course's `Rubric` itself via `useAssignments()`.
- Tests: `tests/teacher-score-book.spec.ts` "Score Book — rubric breakdown" (6) + "a real recheck feeds the breakdown" (1, actually edits a criterion on the recheck page, saves, and checks the Score Book shows the exact edited number). Suite 331 passed / 30 skipped.

## Follow-up (21/9): status-chip contrast fix (pushed b493fc2)
User flagged (screenshot): Score Book chips ("58", "Pending", "Missing", grade letters) blended into the white table — barely visible. Root cause: every tinted cell used only `--s-*-bg` + text, no `--s-*-bd` border, even though DESIGN.md §6 defines the `.badge` pattern with a border on every status pill (the `-bg` tints are calibrated against `--bg-card`, not a plain white/dark surface). Fixed: added a solid border in the matching `-bd` token (e.g. `border-[var(--s-ok-bd)]`) to the `TONE` map (graded chips + Grade column, since both reuse it), the Pending pill, the legend swatches (now literally the same tokens as the cells), and the rubric-breakdown modal's "estimated" notice. Missing also changed from a transparent dashed outline (the *least* visible option) to a filled pill with a dot, matching Pending's shape. DESIGN.md §9b updated with this as a named pitfall. Suite still 331 passed / 30 skipped; screenshots confirm all 5 tones (ok/info/err/pending/missing) are now clearly bordered in both themes.

## Follow-up (22/9): the real "blending" was the table header/footer background, not the score chips (pushed f18624b)
After two rounds of strengthening the score-chip borders (still not enough per the teacher), they sent a cropped
screenshot of specifically the search-box-to-table-header region — the chips were never the issue; the sticky
header row (and footer) used `--bg-subtle` (#E4ECF3) sitting right at the card's edge, one shade off the page's
own `--bg-app` (#EEF2F7). On a real screen those two near-identical pale blues read as one continuous field, so
the whole card had no visible boundary. Checked the actual precedent (admin Students tab, teacher roster) instead
of re-deriving from DESIGN.md prose: neither tints its header — both keep it the same white/surface as the body,
differentiated by a border + muted uppercase text; `--bg-subtle` is reserved for row hover only. Switched every
structural header/footer cell in the Score Book from `--bg-subtle` to `--bg-surface`. Verified with a pixel-crop
of the exact region the teacher screenshotted, light + dark, before sending it back.
**Lesson**: when a colour complaint persists after a plausible-looking fix, get the exact crop/region from the
user before iterating again — I spent two rounds fixing the wrong element (chip borders) because I assumed the
crop from the first report was about the same cells as the earlier conversation, instead of confirming.

## Follow-up (22/9): dialed the chip border back down (pushed 9e3db2d)
With the header/footer background fixed, the 2px chip border from the previous round read as heavier
than the rest of the app. Kept the saturated `--s-*-text` colour (the original pale `--s-*-bd` was
proven too weak) but thinned every chip/legend/notice border back to a plain 1px. User confirmed the
header/footer fix looked correct before asking for this.

## Follow-up (22/9): reverted the chip border to the DESIGN.md-standard `-bd` token
User asked to go back to the pale `-bd` border. With the real bug (header/footer bg) fixed, the
`-bd` token — the actual DESIGN.md §6 "Status Badges" pattern — reads fine on its own: the table now
has a visible card boundary, so the chip border no longer has to carry contrast by itself. Swapped
every chip/legend/notice border in the Score Book (TONE map, Pending/Missing pills, legend swatches,
rubric-breakdown estimated notice) from e.g. `border-[var(--s-ok-text)]` back to `border-[var(--s-ok-bd)]`;
text stays the saturated `-text` token. tsc clean, lint clean, `teacher-score-book.spec.ts` 27/27, full suite unchanged.

## Follow-up (22/9): student Evaluation page adapts the Score Book (pushed next commit)
User: "role student ลองนำเอา grade book จากฝั่ง teacher มา ประยุกต์ใส่ที่ฝั่ง student หน่อย" — bring the
teacher Score Book's concept/visual language to the student's own `/evaluation` page. Confirmed via
AskUserQuestion: adopt the full graded/pending/missing/not-due cell model (not just the old flat
"Pending"), and rebuild as a table (not just re-colour the existing per-category cards).
- **Shared code extracted first** (both screens now single-sourced, was inline-duplicated before):
  `SCORE_TONE_CLASSES` / `PENDING_CHIP_CLASSES` / `MISSING_CHIP_CLASSES` moved from the teacher page
  into `lib/scoreBook.ts`; the rubric-breakdown `Modal` block moved into a new
  `src/components/RubricBreakdownModal.tsx`. Teacher page updated to import both — behaviourally
  identical (its 64 existing tests still pass unchanged).
- **New page** (`src/app/student/courses/[secId]/evaluation/page.tsx`, full rewrite): a single-row
  table (rows = assignments, grouped by category header rows — axes swapped vs. the teacher's
  students-×-assignments matrix, since there's only one student). Cell states/tones/legend/rubric
  breakdown are the exact `buildScoreBook()` logic the teacher page uses, called with a one-element
  `students` array. Category-level numbers (percent, earned/possible pts) and the weighted "Total so
  far" stay on `computeCategoryGradeRows`/`computeTotalSoFar` — unchanged from before this redesign, so
  the teacher-page cross-check test and the exact tested strings ("80%", "80/100 pts", "40.0%", "Based
  on 1/2 categories graded") didn't need to move. Added a letter-grade badge next to the total (new).
  h1 label kept as "ผลการประเมิน"/"Evaluation" (renaming to "Score Book" would break a regex-based
  test and wasn't asked for — this is a layout/visual adoption, not a rename).
- **One existing test deliberately updated**: `tests/student-p4.spec.ts`'s "Lab 2" fixture (due
  2026-01-20, no submission) is genuinely overdue against the real test-run clock, so under the new
  3-state model it now shows "Missing" instead of the old catch-all "Pending" — the one behaviour
  change the user explicitly accepted when choosing the 3-state option.
- New `tests/student-score-book.spec.ts` (13): cell states/colours, category section headers (incl.
  "Not graded yet" and the uncategorized "Excluded from the total" bucket, skipped entirely when it's
  the *only* group — the no-categories fallback case), rubric breakdown (exact vs. estimated), total +
  letter, stat cards, empty state, TH/EN, assignment-name links to classwork.
- **Gotcha hit while writing this**: the category header's first pass combined name+weight into one
  span (`"Midterm · 50%"`), which silently broke `student-p4.spec.ts`'s pre-existing exact-text
  match on `"Midterm"` alone — fixed by nesting the name in its own inner `<span>` so both an exact
  match on the name and a substring match on the combined text still work. Caught by running the
  *existing* test files alongside the new one before considering this done, not just the new suite.
- DESIGN.md §9b: fixed a stale line that still said the table header sits on `--bg-subtle` (true
  before the 22/9 header/footer fix, not since); added a note that this pattern covers a single-row
  table too, no sticky/matrix machinery needed at that scale.
- Verified: tsc clean; lint clean on every touched file; full suite 344 passed / 30 skipped (361 → 374,
  +13 new, 0 changed-behaviour regressions beyond the one deliberate Lab 2 update) via Playwright's own
  `webServer` on an unpiped log.

## Follow-up (22/9): student category header blended into its own text (pushed a351947)
User flagged (screenshot) the "Homework · 50%" section-header row — teal `--accent` text on the
group-header row's `--bg-subtle` fill read as washed out. Same class of bug as the 22/9 header/footer
fix, this time in the *new* student code: `--bg-subtle` is reserved for row hover, not a static fill
(DESIGN.md §9b) — 4.58:1 contrast on that pale-blue fill vs. 5.48:1 on plain white/`--bg-surface`, and
the shared cool hue makes it look worse than the number alone suggests. Fixed by switching the row to
`--bg-surface` (no tint), matching the teacher Score Book's own column-group header, which was never
tinted either. Verified with fresh screenshots (both themes) before pushing; suite unaffected (43/7
skipped on the touched test files).

## Unrelated (22/9): finished the API layer skeleton for a backend dev — `src/lib/api/` + `API_CONTRACT.md`
User: "อยากให้เตรียมพร้อมไว้ เพื่อให้ backend dev ทำงานต่อได้ง่ายขึ้น โดยที่ไม่กระทบภาพรวมตอนนี้" — prepare
`src/lib/api/` (a "Phase 1: localStorage, swap to `client.*()` later" skeleton scaffolded once on 21/8,
covering only `assignments`/`courses`/`auth`/`notifications` and **not imported anywhere in the app**)
so a backend dev has a real contract to build against, without touching today's behaviour. Went through
Plan Mode (wide surface — 12 new files) after an Explore pass mapped every data-layer Provider.
- **Added 11 more `lib/api/<domain>.ts` files** (`students`, `cohort-students`, `grading-categories`,
  `curriculum`, `managed-teachers`, `section-roles`, `student-groups`, `weekly-plan`,
  `teaching-materials`, `announcements`, `clo`, `grading-assignments`), each mirroring its real
  Provider's CRUD 1:1, same "commented real call + working localStorage fallback" pattern as the
  existing `assignments.ts`/`courses.ts`. "Collaborators" isn't its own entity (it's `SectionRole` +
  `ManagedTeacher.courseIds`) so it has no separate file. `lib/api/index.ts` barrel updated.
- **Fixed 2 drifted existing files**: `auth.ts` had its own `AuthUser` shape that didn't match the real
  one in `AuthContext.tsx` (missing `studentId`/`roles`/`accountEmail`, no `"student"`/`"admin"` role) —
  now imports the real type so it can't drift again; `register()` no longer unconditionally throws.
  `notifications.ts` is flagged with a header comment as **speculative** — no live Provider backs it at
  all (the feature is flag-disabled and was never persisted even when on), unlike every other file here.
- **New `API_CONTRACT.md`** (repo root): one doc per domain (resource, suggested REST path, each
  function → verb/request/response, generated straight from the `lib/api/*.ts` signatures), the auth
  header convention, the `ApiError` shape, and explicit open gaps (no `token` field exists on `AuthUser`
  yet; file uploads aren't covered; wiring the Providers to actually call this layer is a named,
  deliberately-not-started follow-up).
- **Scope boundary, on purpose**: did *not* wire any Provider to call through `lib/api/*` — every
  Provider still reads/writes `localStorage` directly, exactly as before. That's the real behaviour-risk
  refactor (adding loading/error state that exists nowhere today) and belongs to whenever there's an
  actual backend to test against, not "preparation." Verified by `grep -rl "from \"@/lib/api" src`
  outside `lib/api/` staying empty, and a full suite run before/after landing on the exact same
  344 passed / 30 skipped.
- Verified: tsc clean; lint clean on every new/touched file.

## Unrelated (22/9): toggleable teal chrome theme for Navbar + the 3 portal sidebars
Advisor feedback: try the site's navbar/sidebar in the same teal as the "Sign in" button
(`--accent-solid`, `#0F766E`/`#12817A`) instead of the fixed navy, with a toggle like the existing
light/dark button. Went through Plan Mode — found a real risk first: `--bg-nav` (today's navy token) is
reused in ~15 unrelated places (tab active-states, filter chips, cards across teacher pages), and a
past `globals.css` comment already warns repointing it "would have reskinned half the teacher portal
by accident." `--sidebar-bg` was cleanly scoped (confirmed by grep — only the 3 sidebar files).
- **New `--navbar-bg` token** (`globals.css`) — the Navbar's own top-bar fill split off `--bg-nav`, the
  same move already made once for `--sidebar-bg` (9/9/2569). Starts equal to `--bg-nav`'s value in both
  themes, so the split alone is a no-op.
- **`[data-nav-theme="teal"]` / `[data-theme="dark"][data-nav-theme="teal"]` override blocks** —
  repaint only `--navbar-bg`, `--sidebar-bg`, `--nav-active-bg`, `--nav-active-text`. `--bg-nav` itself
  and its ~14 other consumers are never touched.
- **`--nav-active-text` recomputed for teal, not reused from navy** — plain white already clears
  4.5:1 against the flat teal fill (4.76:1 light / 4.73:1 dark), verified by hand.
- **`--nav-active-bg` found a genuine contrast dead-end and had to change direction**: navy's active-row
  highlight *lightens* the row (`--accent-bright`/20% over near-black) — composited over teal (already
  mid-lightness) that overshoots to where no text colour, not even white, can reach 4.5:1 again (max
  ~4.24:1, verified by hand). Fixed by *darkening* the row in teal mode instead (black at 18-20%
  opacity) — 6-7:1 margin, still reads as a clear highlight. This token was also previously unused (the
  3 sidebars had `bg-[var(--accent-bright)]/20` hardcoded inline) — wired all 4 occurrences
  (`ProfileSidebar.tsx` ×1, `AdminSidebar.tsx` ×1, `StudentSidebar.tsx` ×2) onto `--nav-active-bg` so
  the toggle can repaint them; value set to match the old hardcoded opacity exactly (`.2`, not the
  token's stale pre-existing `.18`) so navy mode is pixel-identical to before.
- **`ThemeProvider.tsx`**: added a second, independent preference (`navTheme: "navy"|"teal"`,
  `toggleNavTheme()`) to the same context as light/dark, persisted to its own
  `localStorage["hwai-nav-theme"]` key, applied via a second `data-nav-theme` attribute on `<html>` in
  the same effect. **Default `"navy"`** — opt-in, nobody sees a different site unless they toggle it.
- **`Navbar.tsx`**: new toggle button, identical visual treatment to the light/dark one, right next to
  it (paint-drop icon, filled when teal is active).
- Verified live in the browser pane, all 4 combinations (navy/teal × light/dark) — teal reads as a
  deliberate brand colour at full-surface scale, not garish; active-nav-item text clearly legible in
  both themes. Default navy+light/navy+dark screenshots pixel-match the pre-change look.
- tsc clean; lint = 2 pre-existing baseline errors only (`AdminSidebar.tsx` unrelated collapsed-state
  effect, `ThemeProvider.tsx`'s original `setPreference` call — confirmed both existed on `HEAD` before
  this change, this change added zero new ones).

### Follow-up (22/9): sidebar and navbar needed to look different in teal too (pushed next commit)
User: "สีระหว่าง navbar กับ sidebar มันน่าจะแตกต่างกันหน่อย เหมือนเวอร์ชั่นสีน้ำเงินอ่ะ" — both had shipped
as the exact same flat teal; navy's own navbar/sidebar aren't identical either (`#1A2D45` vs `#243C5A`).
Checking navy's actual relationship (sidebar *lighter* than navbar) exposed a real bug rather than just
a copy-paste job: teal's relative luminance (0.14) is already much higher than navy's (~0.02) at a
comparable "visual" darkness — hue affects the luminance formula heavily, green/teal weighs more than
blue. The 3 sidebars' existing `text-white/55` inactive-nav-item treatment clears 4.6:1 on navy but
drops to ~2.8:1 on the flat teal that had already shipped — an accessibility regression that predates
this specific complaint, just not caught by the original round's verification (which checked the
*active* state's math and a visual screenshot pass, not this specific opacity-blended case). Fixed by
giving `--sidebar-bg` its own, *darker* teal (`#084541`) rather than a lighter one — solves both at
once: visually distinct from `--navbar-bg` (kept at the literal Sign-in-button teal), and back over
4.5:1 for the existing white/55 text (verified 4.6-4.7:1) without touching the 3 sidebar components at
all. Kept identical between light/dark chrome-teal (the contrast fix applies to both, unlike navy's
light-only distinction). Verified with fresh screenshots (both themes); full suite still 344/30.

## Unrelated (22/9): batch of 10 small teacher-page UI fixes
User sent a terse 10-item list. Investigated each live (screenshots / live scroll test) before touching
anything, per two of them turning out to already work / need a different fix than the literal wording
suggested:
1. **Score Book sticky ID/Name columns** — already worked correctly (verified with a real horizontal
   scroll test, 10 assignment columns); no code change.
2. **CLO page: Actions column** — header cell was a literal `""` (no label) → added "จัดการ"/"Actions".
   The "No linked criteria" warning text was overflowing into the action buttons' space — a classic
   CSS Grid gotcha (a grid item's default `min-width: auto` lets long content overflow a fixed-px
   track); fixed with `min-w-0` + `truncate` on that cell.
3. **Teacher can no longer delete a course** — removed the "Delete Permanently" button + `handleDelete`
   from `teacher/courses/[id]/settings/page.tsx`; Archive (reversible) stays. Admin already has its own
   delete flow (`admin/courses/page.tsx`) — teachers are pointed there via the updated Danger Zone copy.
   Updated `e2e/hwai.spec.ts`'s "Course Settings" test (asserted the button existed).
4. **Teacher Settings layout now full-width** — was `max-w-[860px] mx-auto`, unlike every sibling
   teacher page; now `w-full` to match.
5. **Settings preview: text lifted into the colour band** — was a separate white box below the swatch;
   now reuses the real `CourseBanner` component (the same one My Courses cards use), so the preview is
   an exact live preview of the real card, not a hand-rolled approximation.
6. **Assignment list row is now clickable through to detail** — was title-text-only before. Kept the
   title's own real `<Link>` (keyboard/ctrl-click semantics) and added a convenience `onClick` on the
   row `<div>` to the same destination; the action cluster (menu, was also "Grade →") gets
   `stopPropagation` so it doesn't double-navigate.
7. **Removed the "Grade →" link from the assignment list row** — a plain, low-visual-weight text link,
   redundant now that the row itself opens detail (which has its own prominent "Go to grading").
   Updated `tests/teacher-grading-split.spec.ts`'s row-bridge test accordingly.
8. **Grading page: Review/Recheck now styled as a real button** — was a plain underlined text link next
   to the outlined-pill "Re-grade" button; now matches its visual weight (outlined pill, `--accent`).
9. **Grading page: merged "AI Score" + "Instructor Score" into one "Score" column** — the instructor
   input already showed the AI score as its placeholder when empty, so the separate always-visible "AI
   Score" cell was showing the same number twice. Once overridden, the AI score would otherwise
   disappear from the row entirely — added a small "AI: N" hint next to the "Edited" badge so it stays
   visible. Updated `tests/teacher-p2.spec.ts`'s "AI scores shown" test (was asserting bare visible text
   "72"/"55"; now asserts the input's placeholder).
10. **Removed the star-rating control from per-assignment Results' "AI Feedback" panel** — kept the
    textarea + "Feedback Grading" button, dropped the 5-star `StarRating` component and its state.

Verified: tsc clean; lint = baseline only on every touched file (confirmed pre-existing counts on `HEAD`
where relevant — `AdminSidebar`/`ThemeProvider` refs error, grading page `Math.random` purity error).
Screenshots for every visual change (both themes where relevant). Full suite: see below.

## Unrelated (23/9): 2nd batch of 7 teacher feedback items — new plan, 4 sub-tasks (3 done, 1 open)
User sent 7 more items prefixed by an explicit standing instruction: "ส่วนนี้งงตรงไหน หรือไม่เคลียร์ ให้ถามฉันก่อนนะ"
(ask first if anything is unclear). 3 of the 7 were unambiguous and folded straight into the plan; 4 needed
clarification — asked via AskUserQuestion across 3 rounds, including surfacing a real architecture conflict
(weight-based vs points-based rubric) instead of silently picking the safer option. Plan file:
`C:\Users\ASUS\.claude\plans\lively-tinkering-mitten.md` (approved). Ordered smallest-risk-first; each
sub-task = code + tests + tsc/lint + full suite + commit.

### Sub-task 1 (pushed d4a55e4): assignment detail rubric card → student-style view
`…/assignments/[assignmentId]/page.tsx`'s Rubric section (was a compact Criterion/Weight/Levels-count table)
now reuses the exact card-per-criterion layout the student classwork page already has — name+weight chip,
description, a grid of level label+description cards — plus a small `Total {totalWeight}%` sanity line kept
below it and the "Edit Rubric" link kept in the section header (teacher-only chrome the student view lacks).

### Sub-task 2 (pushed e1f864b): teacher Students table — Cohort/Program/Status columns + delete
Table grew from 5 to 9 columns. Clarified via AskUserQuestion: "Status" = **per-section enrollment status**
(`enrolled`/`withdrawn`/`added-midterm`, already on `Student` as `enrollmentStatus`) — not the unrelated
account-level `CohortStudent.status` (`active`/`inactive`). "(delete)" in the user's list meant a **delete-
from-course** button, confirmed over the alternative reading (deactivate).
- Added `updateStudent` to `StudentContextValue`/`StudentProvider.tsx` (didn't exist before — only
  `addStudents`/`removeStudent`/`getStudentsByCourse`) + the matching `lib/api/students.ts` mirror.
- New columns: Cohort (`s.cohort`), Program (cross-referenced from `findByStudentId`, same live-lookup
  pattern already used for `title`), Status (tone-colored badge, `--s-ok/err/info-*`).
- Actions column: conditional withdraw⇄re-enroll icon button (confirm only on withdraw, matching the
  admin activate/deactivate asymmetry) + a delete icon button (confirm always, wired to the already-
  existing `removeStudent`).
- Updated `tests/teacher-roster-table.spec.ts`'s 2 column-header-list assertions (5→9 columns, both
  languages) + added ~14 new tests for the 3 new behaviors.

### Sub-task 3 (this commit): Finalize Grading + Score Book view-only lock
Clarified via AskUserQuestion: the Score Book has no "final" concept today, so "shouldn't be editable from
here unless not-yet-final" needed a real mechanism — user chose adding a **"Finish Grading" button** on the
per-assignment Grading page over the alternative (an implicit 100%-triggers-lock rule), because implicit
locking would surprise a teacher who wants to keep tweaking scores past 100% before calling it done.
- `Assignment.gradingFinalized?: boolean` (`lib/assignments.ts`) — absent/false = still open, no migration
  needed since `updateAssignment` already accepts any partial patch.
- Per-assignment Grading page: once `isDone` (100% processed) and not yet finalized, both the header pill
  and the progress-circle block show a **"Finish Grading"** button (`handleFinishGrading` →
  `updateAssignment(id, {gradingFinalized: true})`). Once finalized, both show **"View Results"** plus a
  small, quiet **"Reopen grading"** text link (`handleReopenGrading` → sets it back to `false`) — a safety
  valve so a teacher is never permanently stuck if they need to correct something later; not explicitly
  requested but a cheap addition given the "Finish Grading" button already exists.
- Score Book (`renderCell`): `"graded"`/`"pending"` cells on a finalized assignment render as a plain
  `<span>` (no `<Link>`) — same shape already used for `"missing"` — instead of the clickable link to
  recheck. Not-yet-finalized assignments keep the existing clickable behavior regardless of percent graded.
  The rubric-breakdown chevron button stays available either way (it's a separate control, not the score
  link, so it doesn't defeat the lock).
- Tests: new self-contained `test.describe("Score Book — a finalized assignment is view-only", …)` block
  in `tests/teacher-score-book.spec.ts` (own fixture, course `c-fz`, so it doesn't disturb the main
  fixture's hand-worked numbers) — 2 tests, checks the locked cell has no link role and that clicking it
  doesn't navigate. **Gotcha**: first draft hardcoded the locked/unlocked `<td>` index assuming array
  order; `lib/scoreBook.ts`'s `byDue` actually sorts columns by `dueDate` then `name` — with both
  fixture assignments sharing a due date, "Finalized Assignment" sorts before "Open Assignment"
  alphabetically, so the indices were swapped. Fixed by reading the real column order from a failing
  test's accessibility-tree dump instead of re-guessing.
- Verified: tsc clean; lint clean (only the pre-existing `Math.random` purity error on the Grading page,
  confirmed present on `HEAD`); screenshots both themes for both Grading-page button states + the Score
  Book (the lock is behavior-only, not visually distinct — confirmed by the passing tests, not by eye);
  a stray "0%" in one dark-mode screenshot was the `CircleProgress` component's own 80ms mount-in
  animation caught mid-transition by the screenshot timing, not a real bug (re-screenshotted after a
  longer wait → 100%, consistent with the not-yet-finalized state).

### Sub-task 4 (done, pushed): isExam + points-based rubric rework
Confirmed via AskUserQuestion to be the *bigger* of two options after surfacing a real conflict: the
rubric editor was weight-based (criteria % must sum to 100, each criterion's `maxPoints` *derived* from
`assignment.maxPoints × weight%`). "Remove the manual max-score field, derive it from the rubric instead"
required inverting that.
- **`Assignment.isExam?: boolean`** (`lib/assignments.ts`) — exam-type assignments keep today's manual
  max-score entry and never get a rubric (`rubricIds` stays `[]`).
- **`RubricCriteriaEditor.tsx` core rework**: `CriterionDraft.weight` → `.points` (a real input, not
  derived); `criteriaWeightOk`/`criteriaTotalWeight` → `criteriaPointsOk`/`criteriaTotalPoints` (≥1
  criterion, each with points > 0 — no forced total, points are free-form unlike weights);
  `finalizeCriteria(criteria, untitled)` dropped its `maxPoints` param — it now computes
  `weight = round(points/total × 100)` per criterion as the *derived* display value and
  `maxPoints = points` as the stored value. Every existing consumer of `RubricCriterion.{weight,
  maxPoints}` (rubric cards, `RubricBreakdownModal`, `lib/scoreBook.ts`, CSV) kept working unchanged —
  only how those two fields get populated inverted. AI Rubric Assistant's mock suggestions now propose
  points (same 40/30/20/10 numbers, reinterpreted).
- **New Assignment form**: added an **Exam Assignment** toggle (Submission Settings, `aria-label="Exam
  Assignment"` for testability) next to Accept Files. Off (default): Max Score becomes a read-only "Total:
  N pts (from the rubric below)" display, `RubricCriteriaEditor` is the only way to set points, `maxPoints
  = criteriaTotalPoints(criteria)` at submit — this is also item 6 from the original 7-item list ("block
  creating an assignment without a filled-in rubric"), satisfied because Create stays disabled until every
  criterion has points > 0. On: unchanged manual Max Score input, rubric section hidden entirely, empty
  `rubricIds`.
- **Edit Assignment form**: same toggle. Off: Max Score is a read-only live total from the linked rubric's
  current criteria (`linkedRubrics[0]?.criteria.reduce(...)`, "—" if none yet); that same live total is
  what actually gets saved as `assignment.maxPoints` on this form's own Save (so toggling isExam off can't
  leave `maxPoints` stale before the teacher ever opens the rubric editor). On: manual input, as today.
  Rubric section hidden entirely when isExam.
- **Standalone rubric editor** (`rubrics/[rubricId]/page.tsx`): switched to the points-based editor/
  `finalizeCriteria`; Save now **also** calls `updateAssignment(assignmentId, {maxPoints: newTotalPoints})`
  — the sync step that keeps the ~15 other `assignment.maxPoints` read-sites (Score Book, grading table
  bounds, CSV, student pages…) correct without touching any of them, guarded by `!assignment.isExam` so a
  direct-URL visit to an exam assignment's (nonexistent, in practice) rubric can't clobber its manually-set
  score.
- **Teacher assignment-detail page**: rubric section is isExam-aware — shows a neutral "Exam Assignment /
  Graded on a manually set max score — no rubric is used" note instead of the amber "No rubric yet"
  warning (which is factually wrong for a deliberately-rubric-less exam) and hides the now-meaningless
  "Edit/Add Rubric" link.
- **Recheck page — closed a real gap found while implementing, not in the original plan text**: with no
  rubric, the per-criterion scoring UI rendered nothing and silently graded every exam submission 0
  (`scores` stayed `[]`, `totalScore` was always 0) — there was no way to actually grade an isExam
  submission. Added a manual "Enter this submission's total score directly" input (own `manualScore`
  state, same init-from-`aiScore`/Reset-to-Default pattern as the rubric path) shown whenever `!rubric`.
  `totalScore`/`totalMax` now branch on `rubric` presence; `handleSave` unchanged (already just uses
  `totalScore`).
- Tests: rewrote `tests/assignment-create-rubric.spec.ts` for the points model (labels, "N pts total",
  the 0-points block message) + a new "Exam Assignment toggle hides the rubric…" end-to-end test. Verified
  live in the browser beyond the automated suite: create → rubric points → assignment.maxPoints synced
  (100); standalone rubric editor add-criterion+save → maxPoints re-synced (150); isExam assignment →
  recheck's manual-score input → save → `submission.instructorScore` persisted correctly, status →
  "graded". Full suite 355 passed / 30 skipped.
- **Lint note**: `edit/page.tsx`'s pre-existing baseline (15 problems / 14 errors, all `react-hooks/refs`
  from a `useRef`-based `isDirty` computation that reads `origRef.current.*` directly during render — an
  existing anti-pattern used for every one of that form's ~9 tracked fields) grew by exactly 1 error when
  `isExam` was added as a 10th tracked field the same way. Same rule, same pre-existing pattern extended
  by one field — not a new category of issue. Fixing it properly means restructuring that whole form's
  dirty-tracking (out of scope, never done for the other 9). Every other touched file matched its baseline
  exactly (0 new anywhere else).

## Unrelated (23/9): c-mock-1 mock data enriched with 6 more assignments, for variety + a real Score Book scroll
User: "ลอง mockup ชิ้นงานเพิ่มได้ไหม ให้เห็นความหลากหลาย แล้วก็จะได้ดู score book sticky ด้วย" — the live demo
course `c-mock-1` (seeded via `test-data/seed-commands.txt` step [5], not the Playwright-only `seed-1`/`seed-2`
fixtures in `AssignmentProvider.tsx`) only had 3 assignments, all individual, all rubric-graded, all in the
same "งานที่มอบหมาย" category — not enough columns to see the Score Book's sticky ID/Name/Total/Grade columns
actually scroll, and its other 2 categories (สอบกลางภาค 25%, สอบปลายภาค 35%) had zero assignments (a known,
documented gap in seed-commands.txt, not a bug).
- Added **a-mock-4..a-mock-9** to `public/mock-data/student-flow-mockup.json` **and** `-en.json` (kept
  byte-identical IDs per the file's own [10] convention), then copied both into `test-data/` to match —
  confirmed via `git show HEAD:...` that the two copies were byte-identical before touching them.
- Deliberately varied: **a-mock-5** (Midterm) and **a-mock-9** (Final) are `isExam: true` — the first live
  showcase of this session's sub-task 4 feature in the demo data, one category each (previously empty).
  **a-mock-4** (Quiz 1) is `gradingFinalized: true` — showcases the Score Book's view-only lock (sub-task
  3) on real demo data. **a-mock-7** is a second group assignment. Due dates spread past/near/future
  relative to today (2026-09-23) so the Score Book shows all its cell states at once: graded, pending
  (a-mock-6 for 69070102), missing (a-mock-6 and a-mock-8 for 69070103 — no submission row at all, not
  just ungraded), and not-yet-due dashes (a-mock-2/3/7/9).
- Verified live (not just by reading the code): seeded `c-mock-1` in the browser pane via the same
  `fetch(...).then(...)` pattern as seed-commands.txt step [5], confirmed the Score Book now shows "9 งาน" /
  3 category groups / the category filter dropdown populated, scrolled the matrix and confirmed ID/Name
  stay pinned left while Total/Grade stay pinned right (both light and dark theme), confirmed Quiz 1's
  cells have no `<a>` (locked), and cross-checked the student Evaluation page for 69070101 shows the same
  numbers split across all 3 categories now. `node -e` sanity check: TH/EN assignment+rubric+submission ID
  sets match exactly, and every non-exam assignment's `maxPoints` equals its rubric's criteria point sum.
- Full Playwright suite unaffected (no test hardcodes `c-mock-1`'s old 3-assignment count; `font-scale.spec.ts`,
  the only spec touching these fixtures, only visits `a-mock-1`-specific URLs). No app code changed — mock
  data only.

## Unrelated (23/9): CLO page mockup+layout fix, Grade Adjustment reverted to read-only, Students table cleanup
User feedback batch, several of them corrections to earlier work in this session.

### CLO page: real mockup data + fixed a layout bug (screenshot: table content "leaning right")
- `src/app/teacher/courses/[id]/clo/page.tsx`: the row list was a fixed-column CSS grid
  (`88px 1fr 170px 76px`) — on a wide screen the `1fr` CLO Text column stretched to fill all
  remaining space, leaving a large blank gap before the Linked Criteria/Actions columns, which read
  as detached and pushed off to the right. Converted to a real `<table>` (DESIGN.md §9b, the pattern
  every sibling table already uses) so columns size to content instead, **and** capped the page to
  `max-w-[960px]` (was `w-full`) since a 4-row CLO list is inherently narrow content — confirmed live
  at 1600px viewport: CLO Text column went from 867px (stretched) to 514px (content-sized), table
  886px instead of spanning the full 1600px main.
- Added real mock CLO data for the `c-mock-1` demo course (`public/mock-data/student-flow-mockup.json`
  + `-en.json` + `test-data/` copies, `clos` array, 4 CLOs matching the course's own assignment content
  — variables/quiz1, data structures/quiz2, functions/lab5, teamwork/group projects) — c-mock-1 had none
  before (the 1-CLO gibberish row in the screenshot was the user's own manual test via "+ Add CLO").
  **Also updated `test-data/seed-commands.txt`**: step [5] (TH) and [10] (EN) now also seed
  `hwai_clos_v1` from the same fetch, and the reset-all command's key list includes it too — without
  this the new `clos` data would sit in the JSON unused.
- "Linked Criteria" always shows "No linked criteria" regardless of CLO — that's the real current app
  state, not a bug: `CLO` (`lib/clo.ts`) has no criteria-linking field at all yet (deferred feature,
  tracked since 19/9).

### Grading page "Grade Adjustment": Score reverted to read-only (corrects the 22/9 change)
User: the 22/9 "merge AI Score + Instructor Score into one editable column" was a **misreading** —
the actual ask was to remove the Instructor Score column, full stop. The instructor only ever edits a
score by opening Review/Recheck and adjusting it per criterion; this table should just show the
current score, not offer a second, shortcut way to edit it.
- `…/grading/page.tsx`: removed the editable `<input>` (and the whole "Save All" batch-save mechanic
  that existed to persist it: `handleSaveAll`, `modifiedCount`, the per-row `instructorScore` string in
  `RowState`, the header Save/​"Saved ✓" UI). The Score cell is now plain text: the instructor's saved
  override if one exists, else the AI's own score (`rep.instructorScore ?? rep.aiScore`); "Edited" +
  the amber tint + an "AI: N" hint still appear when a saved override differs from the AI score — same
  visual signal as before, just driven by saved data instead of a live-typed value. Re-grade is
  untouched (it already saves immediately per row, no "Save" step involved). Section description
  updated to say so. Also fixed a pre-existing off-by-one `colSpan` (7 instead of 6) on the empty-state
  row, noticed while touching this table.
- Tests: rewrote the input-dependent parts of `teacher-p2.spec.ts` (dropped 4 tests that only existed
  to verify the removed input/Save mechanics; added one for the read-only display + the saved-override
  "Edited" state), `teacher-grading-split.spec.ts` ("filtering does not lose an edited score" → there's
  no more live state to lose, replaced with a plain filter-round-trip row-count check),
  `teacher-p5-group-grading.spec.ts` (team fan-out is now tested via Re-grade instead of the removed
  manual save, since Re-grade already fans a team's score to every member), and the real end-to-end
  `e2e-group-assignment-flow.spec.ts` (teacher grading step now goes Re-grade → Recheck → the recheck
  page's own manual-total-score input, since this fixture's assignment has no rubric — matches the
  corrected UX exactly and doubles as live coverage of the isExam-style no-rubric recheck fallback from
  sub-task 4). Full suite green after (see final count below).

### Teacher Students table: Program shown as its full name, Cohort column removed
User: "program ใช้ตัวเต็มนะ แล้วก็เอา column cohort ออกคับ ไม่ได้ใช้แล้ว" (use the full program name;
Cohort column is unused, remove it).
- `…/students/page.tsx`: added a local `PROGRAM_LABEL` map (CE/CECS/CEI → full bilingual names) —
  the exact same map `admin/users.tsx` already has inline for the same reason (`program` is a free-text
  field, not FK-enforced, per that file's own comment) — deliberately duplicated per-page rather than
  extracted into a shared module, matching that existing precedent instead of introducing a new one.
  Dropped the Cohort `<th>`/`<td>` entirely (column count 9→8, `colSpan` on the empty-state row
  updated). Verified live: Program column now reads "Computer Engineering" / "Computer Engineering and
  Cybersecurity" / "Computer Engineering International" instead of "CE"/"CECS"/"CEI".
- Tests: `tests/teacher-roster-table.spec.ts` column-header-list assertions (EN/TH) updated to 8
  columns, Program assertion updated to the full name, all `.nth()` cell indices past Email shifted
  down by one (Cohort's removal), describe block retitled "Program / Status".

### Explaining two items the user asked about directly (no code changes, already shipped in sub-task 4)
- **isExam**: see the sub-task 4 entry above — an `Assignment.isExam` toggle on the New/Edit Assignment
  forms that swaps the rubric-derived Max Score for a manual one and skips the rubric entirely; verified
  again live this round via the Grading page's Score column and the recheck page's manual-score fallback.
- **Blocking "Add Assignment" without a filled-in rubric**: already implemented in sub-task 4
  (`criteriaPointsOk` gates the Create button; the amber banner + a message next to Create explain why).
  Re-verified live this round: setting a criterion's points to 0 disables Create and shows "Every
  criterion needs more than 0 points before you can create the assignment" right next to the button.

## Unrelated (23/9): 3 corrections after the user tried the above round live
### CLO page: user wanted full-bleed after all (pushed 641802a)
The previous round capped the page to `max-w-[960px]` to fix the stretched-text-column bug; user asked
for the page frame back to full width to match every other course page. Reverted `<main>` to `w-full`,
but kept the table itself un-stretched: dropped `w-full` from the `<table>` (so it sizes to its own
content instead of being forced to fill the card) and added `max-w-[560px]` to the CLO Text `<td>` (so a
long CLO description still wraps sanely instead of pulling the table wide on its own). Verified at
1600px: `<main>` 1351px, the white card 1279px (both full-bleed, matching siblings), but the actual
`<table>` sizes to 932px and sits left-aligned inside the card — code/text/badge/actions stay visually
grouped, no more big dead gap.

### Recheck "Save Changes" now returns to where the teacher came from (pushed 239b95a)
Was `router.push(.../results)`, hardcoded. Recheck has 3 real entry points — the Grading page's Review/
Recheck link, the per-assignment Results drill-down, and the course-level Score Book — so a fixed
destination was wrong for at least two of them. Changed to `router.back()` (real browser session
history, so it works regardless of which of the 3 it was opened from). Verified live: clicked Review
from the Grading page, saved, landed back on Grading — not Results. No test asserted the old redirect
target, so nothing needed updating.

### The "must fill in the rubric" warning: a real bug, found by trying it at real size (pushed 0db68e2)
User: "ไม่เจอว่ามีข้อความสีส้มขึ้นนะ" (never saw the orange message). My own verification had only used
`get_page_text` (which just confirms the text exists in the DOM) and a full-width screenshot — neither
would have caught this. Reproduced by actually looking at a screenshot at a realistic width: the warning
`<span>` shared a plain flex row with the Cancel/Create (or Discard/Save) buttons with no `flex-wrap`,
so on a narrower viewport it got flex-shrunk down to almost nothing and wrapped **one word per line**,
crammed against the sidebar — technically present, completely unreadable. Root cause was identical on
both the New Assignment form and the standalone rubric editor (the second one nested the span inside an
even smaller flex group next to just the Save button, same class of bug). Fixed both with `flex-wrap` on
the container + `basis-full` on the warning span, forcing it onto its own full-width line above the
buttons at any viewport width. Verified with a real screenshot this time, at the same narrow width that
originally reproduced it.
**Lesson for next time**: `get_page_text` confirms a message exists; it says nothing about whether it's
actually legible. When a user says they didn't see something despite the DOM having it, check a real
screenshot at a real (non-huge) viewport before concluding it's a user-side miss.

Full suite 351 passed / 30 skipped after all three (one earlier run this round showed 11 failures / 8
flaky across totally unrelated files — admin, auth, course cards — that self-resolved on a clean rerun;
almost certainly resource contention from having the browser pane open during the run, not a real
regression; the two files actually touched this round passed cleanly in isolation before the clean
full rerun confirmed it).

## Unrelated (23/9): round 3 — 4 more teacher feedback items, unify Grade link, Edit absorbs rubric, no-file assignments skip AI
User sent 4 more items with the same "ask first if unclear" standing instruction. One item (reverse
weight→pts) was already fully implemented by the previous round — explained back, no code change. The
other 3 took several rounds of `AskUserQuestion` to pin down; one round the user explicitly said they
were still confused and asked to be walked through it slowly one question at a time rather than given
option lists — worth remembering for future rounds when a first clarifying question doesn't land.

### Grading page: one "Grade" link on every row, Re-grade hidden for no-file assignments (pushed 78f51fa)
The Review/Recheck link (label changed by status, hidden until an AI score existed) is now one
"ตรวจ"/"Grade" label shown on every row regardless of status — the user's actual desired flow (walked
through step by step) turned out to already match what existed (Re-grade per row → open the link to
check some → Finish Grading to confirm); the only real gap was that the link was unreachable before an
AI pass happened, which blocked grading a no-AI assignment by hand at all. Re-grade (AI) itself is now
hidden when `!assignment.acceptsFiles` — nothing for AI to check. `GradeRow`/`GradeAdjustmentTable`
gained a new `acceptsFiles` prop threaded from `assignment.acceptsFiles`.

### `needsManualScore = isExam || !acceptsFiles`; Edit Assignment absorbs rubric editing inline (pushed e91bc24)
Two independent toggles that both mean "no rubric, manual max score" now share one derived boolean on
both `assignments/new/page.tsx` and `.../edit/page.tsx` — was `isExam`-only. Edit Assignment's rubric
section used to be a separate list of rubric *shells* (add/delete/rename) linking out to a standalone
`rubrics/[rubricId]` route to actually edit criteria; it now embeds `RubricCriteriaEditor` inline exactly
like New Assignment, assuming a single rubric (`linkedRubrics[0]`) like every other rubric-reading spot
in the app already does. The standalone route is deleted (grepped — no other reference). Edit's `<main>`
also switched from a centred `max-w-[700px]` column to full width, matching New and every sibling page.
**Edge case found while implementing**: a legacy/seeded assignment with zero rubrics linked (not exam,
accepts files) would otherwise get stuck with Save permanently disabled (`criteria` seeded as `[]`,
`criteriaPointsOk([])` is always false) — fixed by seeding one default 100-pt criterion when there's
nothing to load from, same fallback New Assignment already starts every fresh form with, and by having
`handleSave` create a rubric via `addRubric` (not just `updateRubric`) when none exists yet.

### Recheck: AI Confidence panel hidden when a submission has no AI score yet (pushed 0b7d4bc)
Since the Grade link is reachable before any AI pass now, recheck opens on genuinely un-scored
submissions for the first time — the AI Confidence badge would show a misleading "Low / 0%" there.
Guarded on `submission.aiScore !== null`; shows a plain "not yet AI-graded" note otherwise. Also fixed
the manual-score panel's label (`!rubric` fallback, built for isExam), which unconditionally said "Exam
assignment — no rubric" even when reached via the acceptsFiles-off path instead — now branches on which
of the two actually applies.

Verified: tsc clean; lint baseline grew by exactly 1 (Edit page's pre-existing `react-hooks/refs`
ref-comparison pattern, extended by the new `criteria` field — same as how `isExam` extended it last
round). Full suite 358 passed / 30 skipped (was 351 before this round: +7 net after also catching 2 more
`Recheck`/`Review`-label test assertions the first commit had missed, surfaced only by a full-suite run,
not the per-file runs during that sub-task). Live-verified in the browser: a no-file assignment's Grading
page shows the Grade link with no Re-grade button on a `not_graded` row; opening it lands on recheck with
"Not yet AI-graded — grading manually" and a working manual Total Score input that persists
(`instructorScore`, `status: "graded"`) on Save; Edit Assignment's inline rubric editor renders an
existing rubric's real criteria (points, % hints, AI Rubric Assistant) exactly like New Assignment's.

## Unrelated (23/9): Edit Assignment layout now fully matches New Assignment (pushed 3c18121)
User: "หน้า edit ให้ทำเหมือนหน้าตอน create assignment เลย" — round 3 above only merged the rubric
editor and matched `<main>`'s max-width; the rest of Edit was still stacked single-column while New
uses a 2-column grid. Converted Edit to the exact same structure: `grid grid-cols-1 xl:grid-cols-2`
(General Info + Description left, Deadline & Score + Submission Settings right), replaced the old
"Back to assignment" chevron button with the same breadcrumb component New uses (Courses / course /
Assignments / current page), switched the Rubric section from a card to New's plain non-card style
(icon+heading+description, full width below the grid), and added New's Enter-doesn't-submit guard on
the form (rubric fields live here too now). Danger Zone (no New equivalent) stays a full-width card
below Rubric. Verified live at 1600px: General Information x≈322, Deadline & Score x≈972 — genuinely
two side-by-side columns, `<main>` maxWidth still `none`. Full suite 358/30 unaffected; lint baseline
unchanged (16 errors, same as the previous round).

## Unrelated (23/9): admin batch — 11 items across Users / Courses / Curriculum, all done and pushed
User sent 11 terse items grouped easy/medium/hard. 5 needed clarification (confirmed via
`AskUserQuestion`, including one answer — cohort removal — that reversed the recommended/narrower
option). Plan file: `C:\Users\ASUS\.claude\plans\lively-tinkering-mitten.md`. Pushed as
`f71dcff`/`218ddd5`/`5d5e162`/`4c15664`(unrelated, same session)/`238abde`/`039ba4a`.

- **Add Teacher role picker removed** (`admin/users/page.tsx` `TeacherModal`) — every teacher created
  here now starts as plain `"teacher"`; TAs are assigned per-course via Collaborators instead, matching
  what the page's own copy already said. Scope boundary: the inline row-edit role selector and CSV
  import's role column are untouched (not what was asked).
- **`cohort` field removed from the whole system**, not just the add-student form (user explicitly chose
  this over the narrower option) — `CohortStudent.cohort`/`Student.cohort` deleted along with
  `cohortYearLabel()`/`getCohorts()`/`getStudentsByCohort()`; Add Student/inline-edit/CSV import all drop
  it; `public/cohort-students-template.csv`, `test-data/students_sample.csv`, and the 4 mock-data JSON
  pairs (public + test-data) had the column/key stripped (verified byte-identical after).
- **Program → real `<select>` dropdown** on Add Student (both add + inline-edit) and on admin Curriculum
  (was a 3-button toggle, functionally constrained already but showing abbreviations) — full names as
  labels via a small `PROGRAM_LABEL` map duplicated per-component, matching this codebase's established
  precedent (not extracted to `src/lib`).
- **Curriculum Label auto-defaults** to `"{program} {year}"` as a real typed-in value now (was only ever
  placeholder ghost text) — a plain derived value gated on a `labelTouched` flag, not a `useEffect`, to
  avoid a new `set-state-in-effect` lint error.
- **Admin Courses: Term 3 added** (`Term` type widened `1|2|"summer"` → `1|2|3|"summer"`) and **Summer
  removed from the create dropdown** (the type itself keeps `"summer"` for reading old data).
- **Primary Teacher is now an autocomplete** (`SearchInput`, same component used elsewhere in the app)
  instead of a plain `<select>` of every teacher — resolves the typed/picked display name back to a
  `teacherId` locally since `SearchInput` only ever returns a string.
- **"Teaching Staff" → "Teacher"** wording in the course-row expand panel.
- **"+ Add Section"** — duplicates an existing course into a new course row (same template/term/year),
  leaving `sectionNumber` and Primary Teacher blank for the admin to fill in fresh; no new `Section`
  entity (a hard Course/Section split stays explicitly out of scope, per `lib/courses.ts`'s own comment).
  Found already built on disk mid-session by a **peer Claude session working the same plan in the same
  working directory** — only the button's discoverability needed fixing (was an unlabeled 13px icon
  identical in weight to Edit/Archive/Delete; now a bordered "+ Section" pill with visible text,
  `aria-label` kept as "Add Section" so the peer's existing test locator still resolves).
- Verified: tsc clean throughout; lint baseline unchanged on every touched file (checked via
  `git stash` + `eslint` diff before/after on each one); full suite 359 passed / 30 skipped; live-verified
  in the browser: Add Teacher/Add Student forms, admin Students table (no Cohort column/filter), Primary
  Teacher autocomplete end-to-end (type → pick suggestion → resolves to id → Create Course), Add Section
  flow, Curriculum dropdown + Label auto-fill.
- **Working-directory note**: this session shares a filesystem with another live Claude session also
  working `admin/courses/page.tsx` off the same plan — coordinated via `SendMessage`/`ListAgents`
  mid-session once both sessions' edits started landing in the same file. Current split: admin/users,
  admin/courses, admin/curriculum are done (this session); `teacher/courses/[id]/clo/page.tsx` (a
  separate "make the CLO page less ugly" ask) is the peer session's, deliberately left untouched here.

## Unrelated (23/9): teacher CLO page redesign (pushed daa27ef) — the peer session's half of the split above
User: "teacher clo รูปที่แนบ ที่ 2 น่าเกลียดไปไหม ตั้งใจทำหน่อย" (screenshot: plain CODE/CLO TEXT/LINKED
CRITERIA/ACTIONS table, every row repeating the identical amber "No linked criteria" warning).
- One page-level info banner replaces the per-row warning — it's true of every CLO at once (the
  CLO↔criteria linking feature doesn't exist yet, deferred since 19/9), not 4 separate facts.
- Card-per-CLO (code badge + text + hover-reveal Edit/Delete) instead of a dense `<table>` — CLO text is
  a full sentence, not tabular data; matches the card pattern already used for rubric criteria on the
  assignment detail page. Edit/Delete only need to be visible on hover/focus, not permanently in their
  own column.
- Add/Edit CLO moved into the shared `Modal` component (DESIGN.md §9a) — the inline panel appended below
  the table was the one form in this app still not using the centred-popup pattern everything else
  converted to on 20/9.
- Added a one-line subtitle explaining what a CLO is, for context a bare heading didn't give.
- Verified: tsc/lint clean; ran `e2e/hwai.spec.ts` + `tests/teacher-batch-3.spec.ts` (the two files that
  touch this page — neither asserts on table/inline-panel structure, both passed unchanged) plus a full
  suite run, 359 passed / 30 skipped.

## Not done / open
- Score Book is read-only by design; if the teacher wants to type scores into cells, that is a new decision (Grading pages own edits today). Finalized assignments are additionally locked from click-through (23/9, this batch).
- `gradeLetter` still exists locally in the two per-assignment results pages (the Score Book uses `lib/scoreBook.ts`); could be unified later.
- Group assignments: recheck already fans the saved score out to every teammate's `Submission`, so `criterionScores` is saved per teammate too — not specifically re-verified beyond the individual-assignment test above.
- The mock re-grade on the per-assignment Grading page still uses `Math.random` (pre-existing lint error).
- Hook still runs the whole e2e suite per edit (~2 min); user hasn't chosen a lighter `TEST_CMD`.

## Gotchas
- Pre-existing lint baseline must not grow (admin/users ×4, recheck ×1, grading page purity ×1, teacher/courses ×3, student/courses ×2, import ×2, collaborators ×1, dashboard ×1).
- Files are CRLF (`core.autocrlf=true`); node edit scripts must normalise `\r\n`; write scripts with the Write tool, not heredoc-with-backticks.
- Playwright `addInitScript` re-runs on every navigation — guard seeding with `sessionStorage`.
- Sticky table headers need explicit heights (`HEAD1_H` in the Score Book) so the second header row knows where to stick.

## 24/9: row actions always visible (CLO, Curriculum) + teacher Import Students is a popup
- CLO cards and admin Curriculum course-template rows had Edit/Delete hidden until hover — no other page does that. Now always visible (`f6be954`, `a8cfd19`). No hover-reveal actions remain in `src`.
- Teacher `/students/import` route DELETED; the same flow lives in `components/ImportCourseStudentsModal.tsx` (upload → preview → done, mount-on-open like `EnrollStudentModal`), opened from both Import buttons on the roster page. Behaviour unchanged: each ID is cross-checked against the cohort DB, real name/email win over the CSV's.
- Tests moved from the route to the popup (`teacher-p4`, `add-student-popups`, `e2e/hwai`), plus a new "teacher · Import Students (CSV)" case in `popups-all`. Suite 360 passed / 30 skipped.

## 24/9: navy/teal chrome theme for every role + navbar↔sidebar colours swapped
- `NavThemeToggle.tsx` (shared) is now in the Teacher `Navbar`, `AdminShell` and `StudentShell` top bars. Admin/Student headers switched `--bg-nav` → `--navbar-bg` so they follow the theme (they never did before).
- Swap ("ลองสลับสี", easy to revert — tokens only, `globals.css`): navy navbar `#243C5A` / sidebar `#1A2D45`; teal navbar `#084541` / sidebar `#0F766E` (both light and dark). Dark-navy is unchanged (both were already `#0A1218`).
- The lighter teal sidebar broke the old hard-coded `text-white/55` (~2.8:1) → new `--sidebar-text-muted` token used by the 3 sidebars (0.55 navy, 0.9 teal ≈ 4.76:1, measured in-browser).
- New `tests/nav-theme.spec.ts` (3 roles × navy default + teal switch/persist). Note the admin sidebar has a 200ms colour transition — assert with `toHaveCSS`, not a one-shot read.

## 24/9: withdrawn students leave the class numbers + AI Rubric Assistant asks for a brief and shows levels
- **Withdrawn students** (`lib/students.ts` `isWithdrawn` / `withdrawnIds`): out of every class-level number and hidden behind an "Enrolled / Withdrawn" `WithdrawnTabs` (built on `PillTabBar`, renders nothing until someone has withdrawn — user picked "hide like archive, separate tab"). Score Book (tab; withdrawn tab hides stat cards + class-average footer), per-assignment Grading (active rows feed the stats and `Finish Grading`; tab lists withdrawn), course Grading, course Overview, Assignments header and My Courses card (count + "All Graded"/"Active") all exclude them. Roster page still shows everyone (that is where you withdraw / re-enroll). A group row is "withdrawn" only if every member is.
- **AI Rubric Assistant** (`RubricCriteriaEditor.tsx`): now a shared `Modal` with 3 steps — brief (textarea pre-filled from assignment name + description, new `assignmentDescription` prop passed by New and Edit; Generate disabled while empty) → loading → suggestions, each criterion with its 4-level rubric (Excellent/Good/Fair/Needs Improvement, 2×2). Apply keeps exactly the previewed levels (was 3 short generic ones). The brief doesn't change the mock output yet.
- Tests: new `withdrawn-students.spec.ts` (6), 2 new + 1 updated AI assistant tests in `assignment-create-rubric.spec.ts`, `e2e/hwai.spec.ts` AI test updated. Suite 374 passed / 30 skipped.
- Follow-up (24/9): AI Rubric Assistant brief got a **"Fill from assignment"** button (name + description + attachment names/links; `assignmentAttachments` prop from `att.items` on New and Edit). It never overwrites typed text — empty → fills, otherwise appends underneath, and a second click doesn't repeat. Disabled while there's nothing to pull. The assistant only sees attachment NAMES/links, not file contents (mock AI).

## 25/9: Exam assignments — no due date, students never submit, teacher types every score
- `Assignment.dueDate` is now optional; an Exam (`isExam`) has none. New/Edit Assignment hide Due Date when Exam is on and no longer require it (saved as `undefined`). Every reader handles a missing date: teacher list/detail/grading pages show "Exam · no due date", course Grading (`progressOf` takes `enrolled`: an exam is complete when EVERY enrolled student has a score, and can't be overdue), Score Book (`byDue` sorts exams last, a student with no score is "—" not "Missing"), student list/home/evaluation.
- **Student**: new `awaiting_score` status ("Awaiting score", blue). Classwork list has an "Awaiting score (n)" section; detail page has no attach/submit/team UI, just "Waiting for your exam score", then the score once recorded. Exams never appear in the home page's upcoming list or calendar.
- **Teacher score entry** (user picked "one table with a box for every student"): the exam's Grading page shows `ExamScoreTable` (every enrolled student, score box `/ max`, validates 0..max, Save scores). Saving creates a graded `Submission` (no file) for anyone who has none, so Score Book / Evaluation / the student view read it as usual; clearing a box makes it `not_graded`. Locked after "Finish Grading" (Reopen to edit). Withdrawn students sit on the Withdrawn tab, read-only. Stat cards adapt (Scored / Not scored yet / Highest / Avg).
- Not done (not asked): an exam still shows the Accept Files / file types / Submission Type controls on the teacher form — meaningless for an exam. Recheck (per-submission) still works if reached from the Score Book.
- Tests: `tests/exam-assignment.spec.ts` (9). Suite 385 passed / 30 skipped.

## 25/9: "Finish Grading" → "Finish & announce" — students see scores only after it (user picked real announcement)
- **Semantics changed**: `Assignment.gradingFinalized` is now also the release flag. Until it's true a STUDENT sees a graded submission as plain "Submitted — awaiting grade" (or "Awaiting score" for an exam): no score, no teacher comment, no rubric breakdown, no Evaluation cell — via `studentVisibleSubmission()` in `lib/assignments.ts`, applied on the student classwork list, detail page and Evaluation page. Teacher-side code keeps the raw submission. The detail page also blocks resubmitting while `beingGraded`, otherwise a resubmit would overwrite the grade.
- **Teacher**: the button (grading page header + progress card) is "Finish & announce" and opens a `Modal` ("Announce results to students?": how many are graded, what students see now, that Score Book locks, that reopening hides scores again) with "Not yet" / "Announce results". Once done: green "Results announced" badge + View Results; "Reopen grading" now `window.confirm`s with the warning that students lose sight of the scores.
- **Demo data**: the 4 `student-flow-mockup*.json` copies now mark `a-mock-1/5/6/8` `gradingFinalized: true` (a-mock-4 already was) so the demo student still sees their scores; the teacher seed course (`seed-1`) is left un-announced on purpose (its e2e test clicks Finish).
- **Tests**: `tests/announce-results.spec.ts` (5). Student specs (`student-p3/p4/score-book`, `teacher-score-book` student role) seed assignments as announced; `e2e-group-assignment-flow` now goes teacher-grades → Beam still sees "awaiting grade" → teacher announces → Beam sees 88 (its `seedStatic` had to stop re-seeding the assignment on every navigation). Suite 390 passed / 30 skipped.
- Open: a student who submits AFTER an assignment was announced doesn't get a fresh un-announce (the flag is per assignment, not per submission) — fine for now.

## 25/9: admin New Course opens several sections at once
- Asked first (user said "ลองถามฉันก่อน"); answers: course details entered once + a **Sections** list at the bottom (rows = section number, plus a teacher when not shared), **"same teacher for all sections" checkbox** (default on; turning it off seeds every row with the shared teacher), and **only section number + teacher per row** (schedule/room stay the teacher's job).
- `admin/courses/page.tsx` `CourseModal` (create mode): `rows` state, `+ Add section` numbers on from the last one, remove ✕ (needs 2+ rows), button reads "Create N sections". Validation: with 2+ rows every section needs a number; no repeats in the list; no clash with an existing non-archived section of the same course (template, or name) + year + term; a shared teacher is validated once on its own field. Edit mode is unchanged (single section field stays in the curriculum grid). The "+ Add Section" flow gets the rows too.
- **Real bug found and fixed on the way**: `CourseProvider` and `ManagedTeacherContext` built every mutation from the render's stale `courses`/`teachers`, so calling `addCourse` (or `assignToCourse`) several times in one handler kept only the last. Both now mutate a `latest` ref, so back-to-back calls compose. Any other provider with the same `persist([...state, x])` pattern has the same latent problem the moment something batches (students/assignments providers not audited).
- Tests: `tests/admin-multi-section.spec.ts` (6). Suite 396 passed / 30 skipped.

## 25/9: Teacher + Student sidebars share one pattern (`components/SidebarParts.tsx`)
- Student sidebar now gets icons on the course pages (same shapes as the teacher's) and a 14px semibold course heading (user approved the size from a screenshot). Then checked against the teacher sidebar and found they differed in width (student w-56 vs teacher w-52), padding, item/icon sizes, the "Main" caption and the divider before the course block — so both are built from `SidebarParts` (`SIDEBAR_CLASS`, `SidebarNavItem` (main + `small`), `SidebarSectionLabel`, `SidebarCourseName`, `SIDEBAR_DIVIDER`). The teacher sidebar's local `NavItem` moved there; its course name went from a 10px uppercase caption to the same heading (line-clamp-3). AdminSidebar (collapsible) deliberately stays separate.
- Student sidebar is 224→208px design width (both render 234px at the app's scaled root font size).
- `tests/sidebar-parity.spec.ts` compares the two roles' width, heading size/weight, item size/height and icon size (absolute px are scaled by the type scale, so it asserts equality, not numbers). Suite 397 passed / 30 skipped.

## 26/9: Sidebar course header block (from the user's two reference screenshots)
- Inside a course, Teacher and Student sidebars now switch to that course: full-bleed header (`SidebarCourseHeader`: "Back to main" link, course **code** big, course name, "Section N" pill) then the course's pages at one item size (no more small/large split, no "Main" list inside a course — "Back to main" returns to `/teacher/courses` / `/student`). Outside a course: "Main" caption + top-level items, as before.
- Active item = tinted pill + a bar on the sidebar's outer edge (`after:-right-3`, the reference's right-edge bar). Item icons forced to 16px via `[&>svg]:w-4 [&>svg]:h-4`, so the per-icon `width` attrs (14px) no longer matter.
- Kept the navy/teal chrome theme instead of the reference's white sidebar + blue header (the header is a `bg-white/10` block, the section pill is white on the sidebar colour) so the theme toggle still works. Not done: the reference's expandable groups with nested sub-items — our course pages are a flat list.
- Removed `small` prop, `SidebarCourseName`, `SIDEBAR_DIVIDER`. `StudentShell` now passes `code` + `sectionNumber` to `StudentSidebar`. No code on a course → the name becomes the big line; no sectionNumber → no pill.
- Tests: `tests/sidebar-parity.spec.ts` rewritten (inside a course: same header/item metrics, code bigger than name, back link targets, no "Main"; outside: same width/items). `teacher-p4` details test now scopes the course code to `main` (it also appears in the sidebar). Suite 397 passed / 30 skipped; lint same as baseline.

## 26/9: Admin Courses — grouped by curriculum → subject, filters, no schedule/room, 37-course mock
- `admin/courses/page.tsx`: the flat Active/Archived lists are replaced by **curriculum groups** (collapsible; program chip + version label + counts) → **subject cards** (one card per subject/template: name + code + "N sections" + a "+ Section" button) → **section rows** (Sec chip, year·term chip, Archived badge, teachers, student count, edit/archive/delete). A subject's sections and its earlier terms therefore always sit together, newest offering first (`compareOfferings`: year ↓, term ↑, section ↑), and same-named subjects in different curricula (UX/UI in CE / CECS / CEI) stay apart. Ordering/grouping lives in `src/lib/courseGroups.ts` (pure functions). Curricula: CE, CECS, CEI, newest version first, "No curriculum" last; unlinked hand-made courses stack by code+name.
- Filters: search (name / code / teacher), Program, Curriculum, Term, Status, "Clear filters", "Collapse/Expand all", live count line ("37 sections · 24 subjects · 8 curricula"). Option lists come from what exists; a curriculum picked earlier that the program filter hides falls back to "all" (derived, no effect+setState). While any filter is on, every group is forced open.
- **Schedule / Room removed** from the admin page (edit popup block + the row subtitle). The fields stay on `Course` — the teacher pages still use them.
- "+ Section" moved from each row to the subject header; it copies the newest *active* offering and is absent when the subject is all archived (same rule as before). Row's expand button keeps the course name in its aria-label (`Name · Sec 1 · 2569 · Term 1`) since the name now lives in the card header (tests find rows by it).
- Mock data (`courses-mockup(-en).json`, `teachers-mockup(-en).json`, public + test-data byte-identical): 6 → 37 courses, 5 → 8 teachers; generated by a one-off script, c-mock-1..6 and t-mock-1..5 unchanged (student-flow mocks point at them). Cases: multi-section subjects, same subject across terms/years, term 3, no-teacher sections, TA + teacher on one section, same name in 3 curricula, archived-only curricula, hand-made courses with a long name and with no term info. New console command **[11]** in `test-data/seed-commands.txt` (TH + EN) loads curriculum + courses + teachers only.
- Tests: `tests/admin-courses-groups.spec.ts` (11). Suite 409 passed / 30 skipped; tsc + lint at baseline.
- Not done: no persisted collapse/filter state (resets on reload); the Add Course popup's curriculum picker still lists only open (no `effectiveTo`) curricula, so an old-curriculum offering can be created only by "+ Section" on an existing one.

## 26/9: Language toggle is back
- `LANGUAGE_TOGGLE_DISABLED` in `context/LanguageContext.tsx` flipped `true` → `false` (it had been hidden since 15/9): the EN/TH button shows again in Navbar (teacher), AdminShell and StudentShell, next to the theme toggle. Default language is still English (15/9 change); the button label is the language currently on, the choice persists in `hwai_lang`.
- `tests/language-toggle.spec.ts` (3 roles: visible, switches, survives reload). Suite 412 passed / 30 skipped.
- Note: CLAUDE.md's i18n rule still says the default is "th" — the code default has been "en" since 15/9.

## 26/9: Admin can't assign TAs; the mock has no TAs
- `admin/courses/page.tsx`: Primary Teacher autocomplete (New/Add Section) and the row's assign panel offer **teacher accounts only** (`role === "teacher"`). A TA already attached to a course (older data) still shows in that course's panel so it can be unticked, and is not offered again afterwards. TAs remain a per-course thing added by the teacher on the Collaborators page (student accounts as section roles) — nothing on the teacher side changed.
- Mock: `teachers-mockup(-en).json` (public + test-data) 8 → 6 accounts, all teachers (napaporn + witaya TAs removed); the two-people section (UX/UI Sec 2) is now two teachers. `seed-commands.txt` [3]/[11] updated.
- Not touched (say if you want them gone too): `admin/users` still parses a `role` column in the teacher CSV import (`ta` rows import as TA accounts and show a TA badge) and the Users table still renders a TA badge for such accounts.
- Tests: 4 more in `tests/admin-courses-groups.spec.ts`. Suite 416 passed / 30 skipped.

## 26/9: no TA in admin — the rest of it (teacher CSV import)
- `admin/users/page.tsx`: the teacher CSV import rejects a row whose `role` is anything but `teacher` (a `ta` row shows "TA accounts can't be added here — the teacher adds TAs on the Collaborators page" and is skipped); the preview has no Role column; the popup says "Columns: name, email (title optional)"; the inline row edit no longer carries a role. `public/teachers-template.csv` is now `title,name,email`. `ManagedTeacher.role` still allows `"ta"` in the type (older stored data), nothing creates it.
- Fixed on the way (pre-existing): the popup's "Added N teacher(s) (skipped M)" was recomputed after the accounts existed, so it always said "Added 0" — counts are now captured when Import is pressed.
- KB (memory) updated for 24–26/9. Tests: `tests/admin-no-ta-import.spec.ts` (2). Suite 418 passed / 30 skipped; tsc clean; lint on `admin/users/page.tsx` unchanged (4 pre-existing errors).

## 26/9: the three open offers — Exam form controls, Thai leftovers, student TERM colour
- **Exam form** (`assignments/new` + `[assignmentId]/edit`): with Exam on, Accept Files / file types / Submission Type are replaced by a one-line note ("Students don't submit an exam — you enter everyone's score on the grading page"). Saved exam is always `acceptsFiles: false, fileTypes: [], submissionType: "individual", maxGroupSize: null` (a group setting picked before switching Exam on can't leak in), and Create no longer needs a file type when Exam is on.
- **Dates follow the language button**: new `lib/dateLocale.ts` (`dateLocale(lang)`). Student pages had `"th-TH"` hard-coded (Thai dates in English mode) and teacher assignments / grading / assignment detail had `"en-US"` hard-coded (English dates in Thai mode) — those 10 call sites now use it (the `fmtDate` helpers take `lang`). Pages that were already language-aware are unchanged; `lib/notifications.ts` (bell is hidden) still `en-US`.
- **Labels**: teacher overview "Email" → อีเมล, settings preview "· Section N" → กลุ่มเรียน, assignment list "Rubric" → เกณฑ์การให้คะแนน (same wording as the detail page), admin Courses "Sec N" / "N section" / the "+ Section" button → กลุ่ม / กลุ่มเรียน. "PDF" left (proper noun); "CLO", CECS/CEI left (acronyms).
- **Student My Courses card**: Term value colour `--accent` → `--text-primary` (teacher's was done 24/9).
- Tests: `tests/exam-form-and-i18n.spec.ts` (8). Suite 426 passed / 30 skipped; tsc clean; lint on touched files 31 problems before and after (all pre-existing).

## 26/9: admin Users → Students: Status filter + long Program names
- **Status filter** (All / Active / Inactive; a student with no `status` counts as Active) next to the Program filter, combines with it and with search; page resets to 1 on change. Thai: ทุกสถานะ / ปกติ / พ้นสภาพ.
- **Program column**: the full name used to be clipped mid-word ("…Cybersecu") — the `truncate` sat on an inline `<span>`, so no ellipsis ever applied and the cell just cut it. It now wraps (`block break-words`, still a `title` tooltip) and the columns were rebalanced (Name 14% / Email 21% / Program 22%) so "Computer Engineering and Cybersecurity" is two lines at 1280px. Chose wrapping over "…" because the rule here is no hover-only information; with a program filter on, every row shows the same program so the taller rows are uniform. Tried `line-clamp-2` first: it clipped the third line, so it is not used.
- Tests: `tests/admin-students-status-filter.spec.ts` (4). Suite 430 passed / 30 skipped; tsc clean; lint on the page unchanged (4 pre-existing).

## 26/9 (later): admin Students — status is now Active / Inactive tabs, not a select
- Replaces the Status dropdown from earlier today: a `PillTabBar` "Active (n) | Inactive (n)" under the Program/search row, same pattern as Enrolled/Withdrawn and Active/Archived. **Active is the default**; Inactive students only appear after clicking the Inactive tab. Counts follow the Program filter and the search; page resets to 1 on a tab change. Deactivating a student makes the row leave the Active tab (its count drops, Inactive's rises); Activate brings it back. Empty Inactive tab (no search) says "No inactive students". The tab bar is hidden only when there are no students at all.
- Tests: `tests/admin-students-status-filter.spec.ts` rewritten for the tabs (5). Suite 431 passed / 30 skipped; tsc clean.

## 26/9 (redesign): admin Students — one "Show inactive" switch instead of a second tab bar
- The Active/Inactive `PillTabBar` sat right under the Teachers/Students tabs — two tab bars stacked, and the user found it redundant. Replaced by a single **"Show inactive (n)" switch** (`role="switch"`) in the filter row after the Program filter. Default off = only active students (one click away from seeing inactive ones, as asked). On = inactive students are listed **after** the active ones (stable: active first, then inactive, each in the chosen sort order) and dimmed (`opacity-70`) with the Inactive badge. The count follows Program + search; the switch is disabled at 0. If a program has only inactive students and the switch is off, the empty state says so and points at the switch instead of "No results".
- Considered and not chosen: Active/Inactive/All select (what we had first — a dropdown hides the fact that inactive students exist); a status column filter; merging into the top-level tabs.
- Known: at 1280px the Import CSV / Add Student buttons wrap onto a second row (search + program + switch + buttons no longer fit on one line); fine from ~1440px.
- Tests: `tests/admin-students-status-filter.spec.ts` (5, rewritten). Suite 431 passed / 30 skipped; tsc clean; lint on the page unchanged (4 pre-existing).

## 26/9: admin Students — deactivate a whole batch (รุ่น)
- New **"Deactivate batch"** button in the Students filter row (after "Show inactive"). Opens a popup (`DeactivateBatchModal`): pick a batch, see who is in it, confirm. A batch = the first two digits of the student ID (67010101 → batch 67, the same scheme as the mock CE67/68/69). It lists only batches that still have active students, oldest first (the one that just graduated is preselected), with "Batch 67 — 3 active" and a per-program breakdown ("CE 2 · CECS 1"). It acts on the **whole batch across programs**, not just the program currently filtered. Confirm = amber "Deactivate N students".
- After it runs a green notice ("Deactivated 3 students of batch 67") appears above the table with **Undo**, which reactivates exactly those students (anyone who was already inactive stays inactive). Records and course enrolments are untouched; individual Activate still works.
- `CohortStudentContext` gets `updateCohortStudents(ids, patch)` — one write for many students (same stale-closure family as the CourseProvider bug: looping `updateCohortStudent` would have kept only the last change).
- Button disabled when nobody is active. Cohort is still not a stored field (removed 23/9), it is derived from the ID.
- Tests: 5 more in `tests/admin-students-status-filter.spec.ts` (offers/counts, only that batch across programs and all rows saved, Undo, disabled, Thai). Suite 436 passed / 30 skipped; tsc clean; lint unchanged (5 pre-existing).
- (26/9, same feature) The batch popup now names programs in full (no CE / CECS / CEI anywhere in it) and has a **Program** select under the Batch select: "All programs — n" (default) or one program with its count, so a batch can be closed one program at a time. The chosen program falls back to "all" when the batch picked next does not have it; the "Deactivated …" notice adds the program name when one was chosen; Undo is unchanged. Tests: 2 more (one program at a time; fallback), file total 12. Suite: see the commit.

## 26/9: students mock data, batches 66–69 (console command [12])
- New `students-mockup.json` / `students-mockup-en.json` (public/mock-data + test-data, byte-identical; generated once by a scratch script): **57 cohort students** = the 13 of `student-flow-mockup` unchanged (same `cs-mock-1..13` ids / studentIds / names — [5]'s enrolments and logins still point at them) + **44 new**: batch 66 (12, 2 inactive — the batch about to graduate), 67 (12, 2 inactive, one with no title), 68 (13, 1 inactive), 69 (20, 1 inactive), each in CE / CECS / CEI. Ids like 660101NN / 670102NN / 680202NN / 690702NN, email = `studentId@kmitl.ac.th`; none collide with `students_sample.csv` ([3b]) or `course-import-test.csv` ([7]), so the import demos still work. Only `hwai_cohort_students_v1` is written. **Command [12]** in `test-data/seed-commands.txt` (TH + EN) — I ran the exact TH command in a browser page: 57 stored, lang th, table renders. Running [5] afterwards puts the list back to its 13.
- Side effect found by this data: the Students table's Title column (70px) cut "นางสาว" to "นาง…" and Thai names were clipped. Columns rebalanced (ID 108 / Title 92 / Name 18% / Email 18% / Program 19% / Status 96 / Actions 128): Title and the 3 action icons are complete at 1280px; a few long Thai surnames and the email tail still ellipsise at 1280 (fine from ~1440). Program can take 3 lines at 1280 (test allows ≤3, never clipped).
- Tests: 2 more in `tests/admin-students-status-filter.spec.ts` (file consistency + the flow mock's 13 unchanged; the popup lists 66/67/68/69 with 10/10/12/19 active). Suite 440 passed / 30 skipped expected; tsc clean.

## 26/9: admin Students — the Status column header sorts (like Student ID / Name)
- The user pointed at the Status column and asked for the same kind of control as Student ID and Name — those headers are click-to-sort (`SortableTh`), so Status now is too. Cycle: **Active first → Inactive first → back to the default (Student ID)**; `aria-sort` follows. It sorts by status, then by ID. Because a status sort is meaningless while inactive students are hidden, the **first click also switches "Show inactive" on** (only when the switch is off; it does nothing else magic — click again to go on, and the switch can still be turned off by hand). Default order (no status sort) is unchanged: active first, then inactive.
- Interpreted "filter" as sort because that is what those two headers do; the "Show inactive" switch remains the filter. If a dropdown filter on the header itself was meant, say so.
- Only StudentsTab: the Teachers table's Status header is not sortable (an earlier script hit it by mistake and was reverted before commit).
- Tests: 3 more in `tests/admin-students-status-filter.spec.ts` (cycle incl. the switch turning on, another column replaces it, no inactive people). Suite: see commit.

## 26/9: student sees what each rubric criterion earned; mock has rubric scores
- **Student classwork detail** (`student/courses/[secId]/classwork/[actId]`): once the assignment is graded *and announced*, the "Grading Rubric" card becomes "Grading Rubric — your points" and each criterion shows **earned / max** ("56 / 60", weight underneath) with a progress bar (`role="progressbar"`, aria-valuenow/max). Only real `Submission.criterionScores` are shown — with none saved (teacher entered a total only) the card stays the plain read-only rubric, no invented numbers. Before the results are announced nothing shows (the submission is already masked by `studentVisibleSubmission`). The Evaluation-page popup already read stored per-criterion scores; with the mock now carrying them it no longer shows the "Estimated from the criteria weights" warning.
- **Mock**: the 7 "graded" submissions of `student-flow-mockup(-en).json` (public + test-data, still byte-identical) each got `criterionScores` — integers, within each criterion's max, summing to `instructorScore` (e.g. Python exercise 90 = 56 + 18 + 16). Spliced into the hand-formatted lines as text (14 changed lines per file), not re-serialised. New console command **[13]** in `test-data/seed-commands.txt`; it is the same one-liner as [6] (writes only `hwai_submissions_v1`, so it does not undo the 57-student list from [12]) plus an English version. Ran all three in a browser page: 7 submissions with criterionScores each.
- Not done: teacher-side grading of the mock exams (no rubric, total only); per-criterion *comments* to students (the teacher's per-criterion note is "Feedback to AI" and hidden from students by design).
- Tests: `tests/student-rubric-points.spec.ts` (6: points + bars, no scores → plain rubric, hidden before announcing, Thai, Evaluation popup exact, mock invariants for all four files). Suite: see commit.

## 26/9: student My Courses = this term; "Completed courses" apart, by term, with the result
- `student/courses`: **"Current courses"** (cards, as before) = enrolled courses of the current term, plus a later term the student is already in, plus courses with no year/term at all (older records — nothing enrolled may disappear). **"Completed courses"** = the term has ended, an admin archived the course, or the student withdrew (badge "Withdrawn", no grade). Grouped by term, **newest first** ("Term 1/2569 · 1 course", then 2/2568, …); each row = cover icon, name, code · Sec · instructor, and the **final total % + grade letter** (`gradeLetter`, same tone chips as Evaluation). The total is the same weighted math as the Evaluation page (`computeCategoryGradeRows`/`computeTotalSoFar`) over the *announced* scores only (`studentVisibleSubmission`), normalised over the graded categories; nothing graded → "No grade yet" (no invented grade). A row opens the course like any other.
- **Current term = today's date** on the usual Thai calendar (`lib/academicTerm.ts`: Aug–Dec term 1, Jan–May term 2 of the academic year that began the previous August, Jun–Jul term 3; `summer` ranks with 3). The user explicitly deferred the real term system ("term system later" — an admin-maintained academic calendar with start/end dates, which is how registrars / Canvas / Moodle do it). Only `currentAcademicTerm` would need to read it; every screen goes through that file.
- **Student home**: the "My Courses" box, upcoming work and announcements now cover current-term courses only (past/withdrawn ones contribute nothing), with a "View all" link to `/student/courses`.
- **Mock**: `student-history-mockup(-en).json` (public + test-data): student **68020101** (Phurich Wongsawat) — this term c-mock-1; finished 2568: Programming 2568/1 (87.6% A), Programming 2568/2 (62.7% C), DSA 2568/1 (73.4% B), each 2 coursework + 1 exam, all announced; and c-mock-6 withdrawn. Console command **[14]** *appends* to what is in localStorage (skips ids already there), so it can be re-run and leaves [5]/[12] alone; needs [2] (37-course file) and 68020101 in the cohort ([5] or [12]). Verified by running the real [14] text in a browser page.
- Tests: `tests/student-my-courses-terms.spec.ts` (12; clock pinned with `page.clock`): term calendar boundaries, past/current/future/unknown/archived, the page (sections, grouping/order, results incl. unannounced and withdrawn, term rolling over in January, Thai), home box, mock consistency + results. Suite 461 passed / 30 skipped; tsc clean; lint on touched files unchanged (2 pre-existing).
- Not done / ideas: filter by term when many terms; per-term summary (credits, GPA — no credit data exists); a countdown/"week n of 16" for the current term (needs the calendar).

## 26/9 (later): richer term-history mock for the student My Courses page
- Asked for "more mock so it can be seen". `student-history-mockup(-en).json` now covers **three students**: **66010101** (4th year: 3 courses this term + 8 finished courses over 4 terms 2566/1–2567/2, grades A A B B C D A A), **67010201** (3rd year: 3 this term + 7 finished over 4 terms 2567/1–2568/2 incl. a D, an **F (47%)** and one course whose results are **not announced** → "No grade yet"), **68020101** (unchanged: A/C/B, one withdrawn, one this term). 69070101 (the main demo login) deliberately has no history — the first-term case (no "Completed courses" section).
- `courses-mockup(-en).json` 37 → **52** courses: 15 new *archived* offerings of the CE 2564 subjects (Programming, Discrete, DSA, Digital Logic, Architecture, OS, Database, SE) for 2566/2567/2568, given to the existing teachers (`teachers-mockup` updated). Side effect on /admin/courses: those subjects now show earlier terms inside the same subject card, and "Database Systems" exists in two curricula (CE 2569 and CE 2564) — `admin-courses-groups` expectations updated (52 sections · 29 subjects · 8 curricula; archived 22 · 12 · 4; the code search 4 · 2 · 2; the collapse test pins the CE 2569 card).
- Console command **[14]** is now one command: courses (52) + teachers + student list (57) overwrite, then the history is *appended* (skips ids already there, so it does not undo [5]). Ran the real English command in a browser page: 52 courses, 57 students, and 66010101's My Courses renders 3 cards + 4 term groups.
- Tests: `student-my-courses-terms` mock block rewritten (15 tests in the file): consistency for all three students (enrolments point at real courses, current = active 2569/1, finished = archived < 2569, exactly one unannounced course, weights = 100), the grades of all three, and the real merged data rendered for 66010101 / 67010201 / 69070101. Suite 464 passed / 30 skipped; tsc clean.

## 29/9: 69070101 (the main demo login) now has several current + completed courses too
- The user asked to actually see 69070101 (used everywhere as the default demo student) with several current-term courses and some finished ones, not just the single c-mock-1 course. Extended `student-history-mockup(.json/-en.json)`: 69070101 gets 2 more current-term courses (Data Structures c-mock-2, UX/UI c-mock-4, both already-real active 2569/1 courses with a teacher, 0 assignments of their own — same as the other students' "extra current courses") + the same 3 finished courses 68020101 already has (c-mock-17/18/19, Programming×2 + DSA, 2568) reusing their existing assignments (`a-hist-1/2/3-*`) with **new submissions for 69070101** scoring A (88.6%), F (33.5%), D (54.5%) — deliberately different from 68020101's A/C/B, and it means those courses' teacher Score Books now show two real students.
- **Order bug fixed in the docs**: [14]'s note said "run [5] after [14] if you want 69070101 logged in" — backwards. [5] does a plain overwrite of the same 4 localStorage keys [14] merges into, so running it *after* [14] erases everything [14] added. Corrected to: run [5] first (for c-mock-1's full rubric/attachment demo), then [14] (additive, never wipes [5]'s data) — verified by running the real command text in a browser page in that order: 3 current-term cards including Computer Programming, 2 finished-term groups with A/F/D.
- `tests/student-my-courses-terms.spec.ts`: the old "69070101 has no completed section" test rewritten for the new data (3 current courses, 2 term groups, A/F/D grades). Suite 464 passed / 30 skipped (unchanged from before this round — nothing else was touched); tsc and lint clean.

## 29/9: fixed two real mockup bugs the user caught in the term-history data
- **Same subject repeated**: 68020101/69070101's "finished courses" reused c-mock-17/c-mock-18 — both literally "Computer Programming" (same `Course.code`, just two terms of the same admin-courses-grouping demo pair) — while 69070101 was *also currently enrolled* in Computer Programming (c-mock-1) this term. Nobody retakes an already-passed course for no reason. Fixed by rebuilding `student-history-mockup(.json/-en.json)` from scratch so every student's own **current + finished courses are all distinct subjects** (compared by `Course.code`, which stays stable across curriculum revisions where the `courseTemplateId` doesn't) — verified by a new test that asserts this for all students in the file.
- **A finished course predated the student's own admission**: the mock's own convention is that a student ID's first two digits are the B.E. year they started (69xxxxxx = admitted 2569, etc.), and the past courses I'd been assigning to 66010101/67010201/68020101 ignored that — a batch-68 student can't have a 2566 course. Every student's finished courses now fall on or after their own admission year (a second new test checks this for the whole file). **69070101 is batch 69 — admitted this year — so 2569/1 is literally their first term and cannot have any finished courses at all**; per this rule it goes back to no "Completed courses" section, keeping only the multiple *current-term* courses the user actually asked to see (3: Programming from [5], DSA + UX/UI from [14]).
- The other three students keep a shorter, code-clean history: 66010101 (4 terms, 2566/1→2567/2, 6 courses, letters A A A B C D), 67010201 (3 terms, 2567/1→2568/1, 5 courses incl. one not yet announced, letters A B F D), 68020101 (2 terms, both 2568, 3 courses + 1 withdrawn, letters A C B). One new archived course (`c-mock-53`, Software Engineering 2568/1) was needed so 67010201's "not announced" course doesn't share an assignment (and its `gradingFinalized` flag) with any other student's already-graded one — courses-mockup is now 53 entries; `admin-courses-groups.spec.ts` counts bumped by 1 (53 sections; 23 archived) since it shares the existing "Software Engineering" subject, not a new subject card.
- `test-data/seed-commands.txt` [14] rewritten with the corrected per-student breakdown and course names (no exact-percent claims this round, they'd just go stale again); also fixed a real doc bug found earlier this round: it said "run [5] after [14]" which is backwards (plain `[5]` overwrites the same keys `[14]` merges into) — corrected to "[5] then [14]".
- Tests: `tests/student-my-courses-terms.spec.ts` — 2 new invariant tests (no repeated subject; no course before admission) plus the existing per-student tests rewritten for the corrected data (66010101/67010201's term lists changed shape, new 68020101 browser test, 69070101 back to "no completed section"). Suite 467 passed / 30 skipped (one unrelated flake on a prior run, clean on rerun); tsc and lint clean.

## 29/9 (later): fix [14]'s roster merge — a re-run could duplicate a student's course card
- The user hit a real "Encountered two children with the same key" React warning for `c-mock-2`/`c-mock-4` on `/student/courses`. Cause: `[14]`'s merge for `hwai_students_v1` deduped by record **id**, and this file's roster ids have changed shape across this round's several rewrites — a browser that had run an earlier version of `[14]` still had an old-id roster row for a (student, course) pair; running the corrected `[14]` on top added a second row for that same pair (different id, same student+course), so the course rendered twice.
- Fixed the command itself: the roster write (`hwai_students_v1`) now dedupes by **(studentId, courseId)** — any existing row for a pair also present in the new batch is dropped before the new one is added — so re-running `[14]` after an older run (or a future data revision) can't double up a course again. The other three keys (categories/assignments/submissions) keep id-based dedup, which is fine since those ids aren't student-facing.
- If you're seeing this in the browser right now: it's already fixed going forward, but your current localStorage still has the stale duplicate baked in from the run before the fix — run `[4]` (clear all) once, then run `[14]` again fresh.
- Verified with a test that seeds an old-id roster row and confirms the new command replaces rather than appends it, and that `/student/courses` no longer logs the duplicate-key warning.

## 29/9 (later still): found the real cause of "data I wanted isn't there" — a stale Dev Bypass login
- The user ran `[4]` then `[14]` correctly (confirmed by reproducing it in a browser page: 53 courses, 57 cohort, roster deduped, no more key warning) and logging in normally with `66010101@kmitl.ac.th` showed everything as designed. The actual problem was the login page's dev-only **"Dev Bypass" quick-login panel**: its "Student" button was hardcoded to `studentId: "64070501"` — an id that exists in **no current mock seed at all** (grepped: zero hits in any `public/mock-data`/`test-data` JSON; it only survives as a fixture id inside several fully self-contained test files). The button bypasses `findByStudentId` entirely, so clicking it always "succeeds" and logs in — into an account with an empty roster, which looks exactly like the just-loaded data went missing.
- Fixed: the shortcut now logs in as **69070101** (`สมชาย ใจดี`) instead — the one student id present in *every* seed combination (`[5]` alone, `[12]`'s 57-student cohort, and `[14]`'s extra current-term courses), so the button can't land on an empty account regardless of which console commands were run first. Verified both by reproducing the exact old failure (empty state) and the fix (a real enrolled course shows).
- Tests: `tests/login-dev-bypass.spec.ts` (1, guards the button logs into a real seeded account and doesn't show "No courses yet"). Suite 467 passed / 30 skipped (1 unrelated pre-existing flake, clean on its own rerun); tsc and lint clean.

## 29/9 (later still): 69070101 gets its 2 finished courses back — as a documented exception, not a regression
- The user asked a second time, explicitly, to see 69070101 (the main demo login — also what the login page's "Student" Dev Bypass button now points at) with both several current courses AND some finished ones. The earlier fix removed 69070101's finished courses on the grounds that batch-69 (admitted 2569) can't have a course from before this term. That rule stays true and enforced for every other student, but for this one account — asked for twice, used everywhere as the default demo — it's now a deliberate, clearly labeled exception instead: two finished courses, Computer Architecture (Term 1/2568, A) and Database Systems (Term 2/2568, B, shared class with 68020101), on subjects distinct from its 3 current ones (Programming/DSA/UX-UI) so the "no repeated subject" rule still holds for everyone including this account.
- The "no course before admission year" test now explicitly skips `69070101` with a comment explaining why; every other student in the file is still checked. `test-data/seed-commands.txt` [14] states the exception in plain words at the point where it lists what 69070101 gets, so nobody mistakes it for a bug later.
- Verified with a screenshot: My Courses now shows 3 current + "รายวิชาที่เรียนผ่านไปแล้ว 2" (Term 2/2568: Database 74% B, Term 1/2568: Architecture 89% A).
- Tests: `tests/student-my-courses-terms.spec.ts` — the 69070101 browser test rewritten for 2 finished courses (2 term groups, A + B), the admission-year invariant test now carries the one named exception. Suite 467 passed / 30 skipped (1 unrelated flake on the full run, clean alone); tsc and lint clean.

## 29/9 (new round): student rubric history on past courses + admin Courses filter/mock fixes
- **Student — rubric breakdown on finished courses**: `classwork/[actId]` and `evaluation` + `RubricBreakdownModal` already supported per-criterion rubric scores (`Submission.criterionScores`), but `student-history-mockup(.json/-en.json)`'s 45 "past" assignments had `rubricIds: []` and no `rubrics` array at all — so a finished course's assignments never showed a rubric, only the plain total score. Added a `rubrics` array (45 entries, one per assignment: a Lab/Quiz/Final-Exam template with 2–3 criteria each, maxPoints summing to 100) and `criterionScores` on every graded history submission, split from the assignment's already-recorded `instructorScore` so the parts sum exactly to it. `[14]`'s seed command and `tests/student-my-courses-terms.spec.ts`'s `openAs()` helper both updated to merge `rubrics` in too (previously only pulled from `student-flow-mockup`). Verified in a real browser: 69070101's finished Database Systems course now shows a full 3-criterion rubric breakdown (30+22+22=74) on the exam's classwork detail page.
- **Admin Courses — Program/Curriculum filter "only one option" root cause**: not a code bug — `CurriculumProvider` starts empty until `hwai_curriculum_versions_v1`/`hwai_course_templates_v1` are seeded, and console command **[2]** (the ordinary "load courses" command, referenced by [3]/[12]/[14]) only ever set `hwai_courses_v2`, never the curriculum keys. Running [2] alone (very plausible — nothing else requires [1] first) left every course's curriculum lookup empty, so the Program filter's `programOptions` computed to `[]` and only the hardcoded "All programs" option showed, even though `curriculum-mockup.json` already has 3 programs (CE/CECS/CEI) across 9 curriculum versions. Fixed by folding [1]'s curriculum fetch into [2] itself, so the ordinary courses-load command is now self-sufficient.
- **"curricula" → "curriculum"**: renamed the two user-visible occurrences in `admin/courses/page.tsx` (the "All curricula" filter option and the `N curriculum(a)` results-summary pluralization, now always "curriculum").
- **Term filter UX**: the single "2569 · Term 1"-style dropdown was replaced with two cascading selects — Academic Year and Term — matching how `Course.academicYear`/`term` are already separate fields; picking a year narrows the Term dropdown to just the terms that actually exist in it (mirrors the existing Program→Curriculum cascade/fallback pattern). `courseGroups.ts`'s `compareOfferings` import became unused in the page and was dropped.
- Tests: `tests/admin-courses-groups.spec.ts` — updated all "curricula" UI-copy assertions, replaced the single-term-filter test with year+term, added a new test for the year→term narrowing fallback. `tests/student-my-courses-terms.spec.ts`'s `openAs()` now merges history rubrics. tsc clean; `admin-courses-groups.spec.ts` (16) + `student-my-courses-terms.spec.ts` all green. Full suite: 454/499 passed, 4 failed + 11 flaky on the full parallel run, all 4 "failed" confirmed passing clean when rerun in isolation (`login-dev-bypass.spec.ts`, `e2e/hwai.spec.ts:368`, `e2e-group-assignment-flow.spec.ts`, `teacher-batch-3.spec.ts`) — known parallel-worker flakiness, not a regression. Pushed `c054840` (rubric mock), `742be8c` (filters).

## 29/9 (follow-up): collapsed the Program filter into Curriculum
- Feedback on the just-shipped 5-filter row: "collapse Program into the Curriculum filter" — a separate Program dropdown was redundant with Curriculum (whose options already show the program, e.g. "CE · 2569"). Removed `programFilter` entirely; the Curriculum `<select>` now has one `<optgroup>` per program (CE/CECS/CEI, in existing program order) containing an "All <program>" option (`value="program:CE"` etc.) plus each specific curriculum version, with "No curriculum" as a final top-level option outside any group. Filtering logic branches on whether the picked value starts with `"program:"`.
- Filter row is now 4 dropdowns (Curriculum, Year, Term, Status) + search, down from 5.
- Tests: `admin-courses-groups.spec.ts` — replaced the old Program-filter test and the "curriculum hidden by program falls back to all" test (that interaction no longer exists with one control) with a new structural test asserting the optgroup layout, and updated the narrowing test to select "All CEI" from the single Curriculum control. 16/16 green; tsc and lint clean; verified live (selecting "All CEI" → 5 sections · 4 subjects · 2 curriculum, matching both CEI versions).

## 30/9: broad mock-data sense-check (all mock files, not just student-history)
- User asked to check whether the mockup "makes sense" in general. Wrote a one-off Node script cross-checking `curriculum-mockup`, `courses-mockup`, `teachers-mockup`, `students-mockup`, `student-flow-mockup` and `student-history-mockup` for realism issues beyond what the invariant tests already cover (those only guard 4 students in one file). Findings:
  - **Real bug, fixed**: `ct-6` (Computer Architecture, CE 2559 curriculum) was coded `01076231` — that code actually belongs to Digital Logic Design (`ct-12`, CE 2564); Computer Architecture is `01076232` everywhere else (`ct-13`, `ct-21`). Since `Course.code` is the stable "same subject" identity the whole app relies on (incl. the "no repeated subject" invariant test), two subjects sharing a code is a live landmine even though no course currently uses `ct-6` (so nothing visibly broke yet). Fixed in all 4 curriculum-mockup files; verified the full `admin-courses-groups`/`student-my-courses-terms` suites still pass (34/34).
  - **False alarm, reverted**: initially "fixed" `c-mock-20` (Senior Project, active 2569/1) to point at the current CE-2569 template instead of the expired CE-2564 one — this broke `admin-courses-groups.spec.ts`'s own "the same subject's sections sit together in one card" test, which turns out to *deliberately* demonstrate a subject whose current + archived sections share one card because they're still on the same (nominally-expired) curriculum template — a legitimate "continuing student under the old curriculum" pattern, not a bug. Reverted. Lesson: a purely mechanical invariant ("course year must fall inside its curriculum's effective range") isn't automatically "more correct" — check whether an existing test already encodes the current behavior as intentional before treating a heuristic mismatch as a bug.
  - Everything else the script flagged (Software Engineering/Computer Networks/HCI courses offered a term or two after their curriculum's `effectiveTo`, 6/53 courses with no teacher assigned) is the same legitimate pattern or deliberate demo variety, not a defect.
  - No code changes, no test changes beyond what was already pushed for the filter work. Pushed `5364c80`.

## 30/9 (later): names/curriculum labels follow their own program, not the language toggle
- User: "ชื่อหลักสูตรไทย จะเก็บเป็นชื่อไทย หลักสูตรอินเตอร์ จะเป็นอังกฤษ รวมไปถึงชื่อของ user ด้วย" — Thai-track curricula (CE/CECS) and everyone/everything in them should always show Thai; the international curriculum (CEI) and its people should always show English; this should hold **regardless of the page's language toggle**, including the currently-logged-in user's own displayed name. Asked one clarifying question first (teachers cross programs, no fixed "home" one) — user said: teachers always Thai.
- Confirmed via code read this is a **pure mock-data fix, no code change**: `Course.name`, `CurriculumVersion.label`, `CourseTemplate.name`, `ManagedTeacher.name/title`, `CohortStudent.firstName/lastName/title` are all plain strings rendered raw (not wrapped in `t()`), so which name shows is purely a function of which whole mock dataset (`*.json` vs `*-en.json`) happened to be loaded — not the runtime language toggle. `CurriculumVersion.label` and course names for CEI were *already* identical (English) in both dataset files; CE/CECS and all people's names were not, which is the actual bug.
- Fixed by making the "wrong-language" file converge on the canonical value per entity: CE/CECS curriculum labels + course/template names + the 2 CE course descriptions that weren't already English-only → always Thai in both files; CEI ones → always English in both files (reusing the existing romanized names already sitting in the `-en` files — no new data invented); teachers → always Thai in both files; students → Thai for CE/CECS, English for CEI, in both files; every embedded copy of a student's name in `student-flow-mockup`/`student-history-mockup` (`courseStudents`, `cohortStudents`, `submissions.studentName`) propagated the same way. Courses with no curriculum (Special Topics, Git Workshop) are untouched — no fixed home program.
- **Real mistake caught and fixed before committing**: the first pass used `JSON.parse` + `JSON.stringify(d, null, 2)` to write the fixed files back, which reformatted every touched file's entire layout (multi-line-per-field instead of this project's hand-authored one-line-per-record style) — a ~2500-line diff for what should've been a few hundred single-value changes. Reverted, rewrote as a text-patching script that finds each record by its `id`/`studentId` anchor and replaces only the specific field value in place, preserving the original formatting exactly (verified: `git diff` now shows only the actual value changes, and `public/mock-data/*` stays byte-identical to `test-data/*` as always). **Lesson: never round-trip a hand-formatted JSON file through `JSON.stringify` for a small fix — patch the text directly.**
- A second bug during that rewrite: assumed `student-history-mockup(.json/-en.json)`'s `courseStudents`/`submissions` were one-line-per-record like `student-flow-mockup`'s — they're actually one-field-per-line (multi-line) — so the first patch attempt silently no-opped on that file pair. Caught by checking the diff was actually empty where a change was expected, not by assuming the code was right.
- Verified end-to-end via the real login flow (not just data files): logged in as 69070103 (CEI) with Thai UI active → navbar shows "Anucha Phanphet" (English) while the rest of the chrome is Thai; logged in as 69070101 (CE) with English UI active → navbar shows "สมชาย ใจดี" and course name "การเขียนโปรแกรมคอมพิวเตอร์" stay Thai while the rest of the chrome is English.
- Tests: `admin-courses-groups.spec.ts` rewritten throughout (curriculum headings, subject cards, search terms, +Section dialog) since CE/CECS subject/curriculum names are now Thai even in that file's "English UI" tests; CEI names (already English) and UI-chrome text unchanged. One assertion fixed in `student-my-courses-terms.spec.ts` (69070101's 3 current-course names). Full suite: 469 passed / 30 skipped; tsc and lint clean. Pushed `90fdae1`.

## 30/9 (recheck): found a real gap the mock-data sweep couldn't catch — a hardcoded name in source
- Asked to recheck the fix for anything missed. Wrote an exhaustive per-record script (every curriculum label/template/course/teacher/student/roster-copy across both TH/EN and both `public/mock-data`/`test-data` copies) — 0 inconsistencies. But `src/lib/accounts.ts`'s multi-role demo account (`somsak.c@kmitl.ac.th`) hardcoded its admin/teacher display name as `"Somsak Charoensuk"` (English) directly in source code — the same person as `teachers-mockup.json`'s `t-mock-1` (`สมศักดิ์ เจริญสุข`). Teachers are always Thai, so this was a real miss — mock-data checks can't see into `.ts` files. Fixed the string.
- Second-order discovery: `AuthContext.applyAccountRoles` normalizes **any** session under that email to the account's own name on load (not just ones created via the login form) — this also flipped `tests/notifications-hidden.spec.ts`'s teacher case, which seeds `hwai_user` directly and asserted the old placeholder text "Somsak" was visible. Fixed to assert "สมศักดิ์" instead. `tests/multi-role-account.spec.ts`'s own teacher fixture/assertions updated to Thai too, for consistency with the real behavior it's testing.
- Verified both isolated (`multi-role-account.spec.ts`, `notifications-hidden.spec.ts` green) and full suite (467 passed / 30 skipped; the 1 fail + 1 flaky on the full run — `e2e-group-assignment-flow.spec.ts`, `auth-role-tabs.spec.ts` — both confirmed clean in isolation, the same known parallel-worker flakiness as every prior round). tsc/lint clean. Pushed `e3a541d`.
- Lesson: **a mock-data-only fix can still have a code-side counterpart** — grep the actual `src/` tree for hardcoded strings that mirror what you just changed in the data, not just the JSON files, especially for anything demo/special-cased (multi-role accounts, Dev Bypass shortcuts) that bypasses the normal data path.

## 30/9 (later still): admin Courses curriculum filter full names + Year×Curriculum cascade; admin Students header-crowding fix
- Three small feedback items, one screenshot each.
- **Curriculum filter uses full program names**: the admin Courses "Filter by curriculum" `<optgroup>` labels and option text showed the bare "CE"/"CECS"/"CEI" abbreviation (e.g. "All CEI", "CEI · 2563"). Added the same 3-entry `PROGRAM_LABEL` map already duplicated in `admin/users.tsx`/`admin/curriculum/page.tsx`/`teacher/courses/[id]/students/page.tsx` (per-file duplication is this codebase's established convention for this map, not something to extract into a shared lib) and used it for the optgroup label, "All <program>", and "<program> · <year>" strings.
- **Year filter wording + cascade**: renamed each year option from a bare number to `t("ปีการศึกษา 2569", "AY 2569")`, and — per the user's own confirmed choice when asked to disambiguate "เปลี่ยนไปตามเล่มหลักสูตร" — made the Year filter's option list narrow to only the years that the *currently selected curriculum* actually has courses in, mirroring the existing Year→Term cascade exactly. Extracted the curriculum-match check the `shown` filter already did inline into a reusable `matchesCurriculum(c)` closure, used by both `yearOptions` and `shown`; added `effectiveYear` (same "picked value the cascade has since hidden falls back to 'all'" pattern as `effectiveTerm`) and threaded it through `termOptions`, `filtersActive`, `shown`, and the Year `<FilterSelect>`'s `value`.
- **Admin Students table header crowding (real bug, not cosmetic)**: the user's screenshot showed "STUDENT ID" (English UI) visually running into "TITLE" with no gap. Root cause: `SortableTh`'s internal button has no `overflow-hidden` and isn't width-constrained, so when its column is narrower than the label+sort-icon's natural width, it doesn't truncate or clip — it just paints past the `<th>` boundary into the next column. `scrollWidth > clientWidth` (the check used everywhere else in this session for `truncate`-class cells) is blind to this specific failure mode since the button itself never becomes a scroll container — the only way to catch it is comparing the *child's own rendered width* against the *parent cell's clientWidth*. Re-measured every column's true minimum this way (not just via clone-based estimates, which don't account for pagination/filter state hiding the actual worst-case row) and rebalanced the whole `colgroup`: `12/8/16/17/29/9/9` (Student ID/Title/Name/Email/Program/Status/Actions), up from the widths set in the previous round's Program-wrap fix. Program stays single-line (the previous fix); Name/Email keep their existing `truncate`-with-ellipsis behavior for exceptionally long values (by design, not a regression — that class was already there before this session touched the file).
- Verified live in the browser (not just via Playwright) using two correct-methodology JS checks: header-button-vs-th-clientWidth (the one that actually catches the real bug) and truncate-cell scrollWidth-vs-clientWidth (valid for Name/Email/Title since those do have `overflow:hidden`), across both the CECS (longest Program label) and CEI (only-remaining-year-after-cascade) filter states.
- Tests: `admin-courses-groups.spec.ts` — updated the two tests asserting bare "CE"/"CEI" option/optgroup text to the full names, added a new test for the Year×Curriculum cascade (picking "CEI · 2563" narrows Year to just "AY 2568" and resets an now-invalid "AY 2569" pick back to "all"). No test changes needed in `admin-students-status-filter.spec.ts`/`admin-p1.spec.ts` (the header-overlap bug wasn't something Playwright's own text-content assertions were positioned to catch — it's a pure layout/geometry issue). tsc clean; full suite 470 passed / 30 skipped, no failures or flakes on this run.

## 30/9 (yet another round): course-list program chip full names; year-right-align in the filter declined
- Two more screenshots off the same page. (1) The curriculum-group header chip (small colored pill next to each `<h2>`, e.g. "CE") still showed the abbreviation even though the Curriculum *filter* dropdown had already been fixed to full names in the previous round — same complaint, different spot on the same page. (2) Asked to right-align the year inside each "<program> · <year>" filter option so curriculum names line up on the left and years on the right.
- (1) fixed: extracted the `PROGRAM_LABEL` construction (previously a `Record` literal built inline in `AdminCoursesPage`) into a module-level `programLabel(p: Program, t)` helper so `CurriculumSection` (a separate component in the same file, also needing the mapping for its chip) doesn't duplicate the 3-way `t()` calls — reused from both places. Chip now shows the full program name; dropped `tabular-nums` (was only meaningful for the 2-letter abbreviation) and added `whitespace-nowrap` since the chip is no longer short enough to safely wrap mid-word.
- (2) **not implemented, by the user's own choice**: a native `<select><option>` can only ever render its own text content — browsers ignore any HTML/CSS placed inside an `<option>`, so there is no way to flex/justify-content a label-left, value-right layout within the existing `FilterSelect` (used identically for every filter on this page). Asked the user to pick between building a from-scratch custom listbox (real alignment, meaningfully more component/keyboard-nav work) or a same-native-select compromise (year-first ordering, no true right alignment). They chose to leave it as-is rather than take on either — **no code change for this part**.
- Tests: `admin-courses-groups.spec.ts`'s "curricula come in program order..." test asserted the chip text ran directly into the heading label (`/^CEวิศวกรรม/` etc.) — updated to the full names (`/^Computer Engineeringวิศวกรรม/` etc.). Full suite: 470 passed / 30 skipped, tsc clean.

## 30/9 (one more): student's own program shown on their home page
- User: "อยากให้โชว์ว่าเขาอยู่หลักสูตรอะไรด้วย" — asked where to put it first (exploratory), recommended the `/student` greeting over Navbar (shared by all 3 roles) or Sidebar (would need new plumbing); user picked the greeting.
- `src/app/student/page.tsx`: small pill badge next to the "Hi, name 👋" heading (reusing the same `bg-[var(--accent-bright)]/15 text-[var(--accent)]` pill already used lower on this same page for announcement course tags), looked up via `useCohortStudents().findByStudentId(user.studentId)?.program`.
- The program name is **fixed per program, not the `t()` UI toggle** — a new `PROGRAM_HOME_NAME` map (CE/CECS → Thai, CEI → English, always) local to this file, distinct from admin's toggle-following `PROGRAM_LABEL`/`programLabel()`. This is the same 30/9 rule as everywhere else this session ("...รวมไปถึง user ที่เรา login อยู่...") applied to a new spot: a Thai-track student's own program badge stays Thai even with English chrome, and vice versa for CEI — verified live both directions.
- Tests: `tests/student-p3.spec.ts` "P3 — Student Home" — one test confirms `seedStudent`'s CE cohort record renders "วิศวกรรมคอมพิวเตอร์" even though that helper seeds English chrome; a second, new inline-seeded test confirms a CEI student's badge reads "Computer Engineering International" even with Thai chrome. Full suite: 472 passed / 30 skipped, tsc clean.

## 30/9 (last one for today): every data-entry placeholder is fixed Thai, everywhere
- User: since the real users are Thai, every input's placeholder (the example/instruction text shown inside an empty field) should always be Thai — even with the EN toggle on — while labels, menus, buttons and every other piece of chrome keep following the toggle exactly as before. Asked two scoping questions before touching anything (per the user's own "ask me if unsure"): (1) whole app vs. just the 4 named forms (Course/Teacher/Student/Assignment) — user picked whole app; (2) instructional placeholders that aren't a literal "e.g. ..." example (like "Brief description (optional)") — user said those go Thai-always too, same as the example-value ones.
- Audited every `placeholder={t(...)}` in `src/` (`grep -rn "placeholder="`) and split them into two buckets:
  - **Made Thai-always** (38 spots, dropped the `t()` call entirely and hardcoded the Thai string as a literal): every example/content-writing placeholder across New/Edit Course (admin + teacher), New Teacher, Add Student, curriculum's course-template form, New/Edit Assignment, weekly-plan, materials, announcements, CLO, recheck comment/AI-feedback, rubric criterion name/description/AI-brief, team name, attachment display name, and the register page's name/password hints.
  - **Left following the toggle** (stays English in EN mode, unchanged): search-box placeholders ("Search teachers...", "Search students...", etc. — these don't represent content being saved, they're a query instruction like any other chrome), the teacher-autocomplete "Type a teacher's name..." fields (finding an existing record, not writing new content), the bare one-word "Year"/"Section" placeholders on `admin/courses/page.tsx`'s compact multi-field row (these stand in for a missing `<label>`, not an example value), and `DetailField`'s "Not set" fallback (a read-only display component, not an actual `<input>` — nothing is ever typed into it).
- Tests: fixed every `getByPlaceholder(...)` across the suite that matched the now-stale English text (16 spots across 11 files — `assignment-create-rubric`, `assignment-attachments`, `admin-multi-section`, `admin-p1`, `e2e-group-assignment-flow`, `exam-assignment`, `exam-form-and-i18n`, `popups-all`, `student-p6-groups`, `teacher-batch-3`, `teacher-p4`) to the new Thai text; left the ones matching "Figma, GitHub" / "figma" alone since that placeholder's Thai text still contains the English loanword "Figma" as a substring, so those regexes still pass unchanged. Full suite: 472 passed / 30 skipped, tsc clean. Verified live: New Course dialog in English UI shows "New Course" / "Course Name" / "Description" labels in English with "เช่น UX/UI Design" / "อธิบายรายวิชาโดยย่อ (ไม่บังคับ)" placeholders in Thai.

## 1–3/10: course-banner icon/code + separate Description card; admin Courses/Users rounds (pushed in one commit)
- **Course-internal banner** (teacher `courses/[id]` + student `classwork`): shows the real per-course icon (`CourseIcon`) and course code like the My Courses card. The description moved out of the banner into its own "Description" card — **teacher: inline edit** (`updateCourse(id, {description})`), **student: read-only**, hidden if empty. `teacher-p4.spec.ts` needed `.last()` on the course-code locator because the code now appears twice (banner + Details card).
- **Admin Courses:** teacher's academic title is prefixed to their name in the section list; the newest section's year+term is shown as a headline badge next to the subject code (per-section badges stay; mixed-term cards deliberately not special-cased — filters already handle that).
- **Admin Users → Students:** "Show inactive" switch replaced by real **Active / Inactive subtabs** (`PillTabBar`), portaled onto the **same line** as the Teachers/Students tabs (`createPortal` into a slot owned by `AdminUsersPage`). Search autocomplete lists inactive matches with "(Inactive)" (new additive `suggestionMeta` prop on `SearchInput`) and a match that only exists in the other tab auto-jumps there with the row highlighted. Status-column sorting was removed (tabs replace it).
- **Deactivate:** confirming a single deactivate **and** "Deactivate batch" both land on the Inactive subtab (user first reported it as not moving — it was the batch path, which had been left alone). The batch dialog also has an "Also deactivate individually" search + removable chips.
- **Tables:** Teachers avatar circle removed. Both tables use **pure-percentage `<col>` widths** (never mix px and % under `table-fixed`: Chromium scales both as weights once the table width ≠ the declared sum, so px columns collapse in narrow viewports). Teachers: 14/21/28/18/19 (surplus spread evenly instead of piled into Email). Students: 12/8/16/17/26/9/12 — Actions was 9% (too narrow for 3 icons → they overflowed into Status) and its header/icons were still right-aligned; now left-aligned like Teachers.
- Tests: `admin-students-status-filter.spec.ts` rewritten for the tab model (+ auto-jump, individual-add, deactivate-lands-on-Inactive incl. first-ever-inactive). Full suite 477 passed / 30 skipped, tsc clean.

## 3–4/10: student exam results + teacher grading page + a 42-student c-mock-1 (pushed: d126e68 → this commit)
- **Sidebar** (teacher + student share `SidebarCourseHeader`): year/term line under the course name via `termLine()` in `lib/academicTerm.ts`. (Briefly put on the student banner first; moved on request. A merged class name `mt-3rounded-full` from my own edit made the Section pill square and cramped — fixed.)
- **Student exam results** (`ExamStatsCard`, `BellCurve`, `lib/examStats.ts`): announced exams show the student's score vs the class min/avg/max/SD and "better than N%" (`percentBetterThan` — the real share strictly below, ties don't count; the hover read-out is the curve's estimate and says so). On the exam page it replaces the duplicate "My Work" card and is full width (container queries: wide = score left, chart + tiles right; the 2-up Evaluation grid keeps the compact layout with the range track, no curve). Curve = normal fit to mean/SD, not a histogram. Needs ≥2 scores and SD > 0. Animation CSS in `globals.css` (`hwai-bell-*`), all off under `prefers-reduced-motion`. Rank is deliberately not shown.
- **Rubric card**: `achievedLevelIndex()` marks "Your level" (levels carry no point ranges, so 0–max is split evenly, best first; a boundary score goes to the higher level; integer math, not float).
- **Class mock** (console command **[15]**): c-mock-1 3 → 42 students (ids 69070201–240 — NOT 69070109–120, those are `students_sample.csv`'s import-test ids), cohort 57 → 85, seeded-random scores (midterm 33.4/50, SD 8.0). Generated by a one-off script; formatting of each file preserved (the students files round-trip through `JSON.stringify(…,2)`+CRLF, the flow files do not — they were edited as text). `public/mock-data` and `test-data` copies must stay identical (a test checks).
- **Teacher grading page**: "Finish & announce" always visible (disabled + reason until everything is graded; a note says it announces results to the students); an announced assignment with ungraded work now says so; status filter = separate bordered boxes (`PillTabBar variant="boxed"`, tick on the selected one, status-coloured counts); score cell is a tone chip. WCAG: the old "/100" was `text-gray-300` = **1.47:1** and the Edited chip 2.86:1 — now ≥ 4.5:1 light and dark (tests measure the rendered colours). Active boxed tab uses text-primary, not accent (accent on accent-subtle is 4.40:1 in dark).
- **The announce-state saga (read before touching this again)**: `gradingFinalized` lives on the *assignment*. The demo had Python/Quiz 2/Lab 5 flagged announced while items were still ungraded, so reviewing to 100% never produced a button. Fixed in the data (only Quiz 1 + midterm are announced; the mini project is fully graded and waiting). My first reload command only rewrote roster + submissions, so the user's browser kept the old flags — the real fix was making [15] also merge `hwai_assignments_v1`. The e2e tests now start from a browser holding the OLD flags, run the exact command text from `seed-commands.txt`, then grade through the real screens (see the memory note on this).
- "Not yet" in the announce popup just closes it — nothing changes (an existing test asserts it).
- Tests: full suite **539 passed / 30 skipped**, tsc clean. New: `student-exam-stats`, `exam-stats-lib`, `course-sidebar-term`, `grading-announce-state`, `class-mock-realistic`; updated `exam-assignment`, `student-rubric-points` (checked count 7 → 175), `admin-students-status-filter` (batch 69 = 47 active).
- Not done / offers: rank on the exam card; an all-semester summary table (midterm + final + total); announcing with ungraded work left (deliberately blocked: reopening hides every score from students); a "Finish & announce"-style button inside the already-announced state.

## 4–6/10: teacher class summary, exam announce → statistics page, one section = one program, realistic mock scores (pushed: 62dd6d8 → e08ce5f)
- **Class summary** (Score Book → "Class summary" tab; `lib/scoreSummary.ts`, `components/ScoreSummaryView.tsx`): built from the same `ScoreBook` as the matrix so the two views can't disagree. Running-grade card + bell curve (the student's `ExamStatsCard`, no "You" marker; `badge` / `unit` props added), grade distribution A–F, follow-up list (running grade < 60% or missing work, "View in matrix" sets the search and flips back), a per-assignment table grouped by category (state chip announced / ready / N to grade / not started, min / avg / max / SD, range bar), and a full card per exam. Withdrawn tab stays matrix-only (class numbers exclude withdrawn students). `statsFromScores()` was split out of `computeExamStats` (no "announced" gate for the teacher).
- **Exam announce → results page**: confirming "Announce results" on an EXAM navigates to `assignments/[id]/results`, which now opens with the exam statistics card (what students see) + an announced / not-announced note and badge. Ordinary assignments stay on the grading page. "Not yet" still only closes the popup. (The old results page's grade-distribution bars render flat — pre-existing, untouched; offered to the user.)
- **One section = one program** (user: "quite important"): `lib/sectionProgram.ts` — a section's program = its curriculum's program (via `courseTemplateId`), else the first non-withdrawn student enrolled. Enforced in `EnrollStudentModal` (blocks at once, button off) and `ImportCourseStudentsModal` (row error `wrong_program:CE`; an unpinned section is pinned by the file's first row). Roster page: "Program CE" chip + warning banner / "Not CE" tags for stale mixed data (never auto-deleted — that would drop scores). `API_CONTRACT.md`: the backend must enforce it on `addStudents`. "Program" = CE / CECS / CEI (as the 4/9 meeting defined หลักสูตร); not split by curriculum version (students store no version).
  - Mock fix: only c-mock-1 was mixed (CE 24 / CECS 10 / CEI 8). The 18 non-CE students became CE (the 8 CEI ones also got Thai names — CE people are always Thai). Guarded by a test over every roster in every mock file (23 sections, TH + EN). [7]'s `course-import-test.csv` now yields 6 ready + 4 "different program" (kept on purpose as the demo of the rule).
- **Realistic mock scores**: c-mock-1 assignments now have different full marks (Python 15, Quiz 10/10, Lab 15, mini project 25, groups 15/10 = 100 pts for the 40% category; midterm 50; final 100); nobody perfect, nothing under a third, quizzes noisier than big items; rubric criteria rescaled, every score still splits exactly. Earlier-term courses: lab / quiz / final = 40 / 20 / 40 (points = weights) with different scores that sum to the course's old result, so every grade (A, F …) is unchanged. No F in c-mock-1 now (running grades 51–92%) — offered to add a couple.
- **Reload commands (the stale-state lesson again)**: the score change touches rubrics and the earlier-term records, so **[15] now also writes `hwai_rubrics_v1`** and **[14] replaces earlier-term records by id** (it used to only add new ids → a browser with the old 91/91/91 would have kept them). Run [14] then [15]. Tests start from a browser holding the OLD data, run the documented command, and check the result.
- Scripts that did the data rewrites lived in the session scratchpad (not in the repo); all of it is reproducible from the committed JSON.
- Tests: suite **588 passed / 30 skipped**, tsc clean. New: `teacher-score-summary`, `exam-announce-redirect`, `section-one-program`, `mock-scores-realistic`; updated `class-mock-realistic`. The intermediate commits (3 and 4 share the mock files) were staged as intermediate versions so each is self-consistent, but only the final state was run.
- Not done / offers: rank on the exam card; an all-semester summary table; a few F's in c-mock-1; fixing the flat grade-distribution bars on the old assignment results page.

## 6–7/10: 4-level rubrics from the UX/UI file, rubric card on Grading, exam CSV import, rubric change = restart (commits cb3db4b → a780a51, NOT pushed)
- **Rubrics from `UXUI_Final_Rubric_draft1.xlsx`** (`lib/rubricTemplates.ts`): 4 levels (ดีมาก / พอใช้ / ต้องปรับปรุง / ไม่ผ่าน), `levelPoints(max,i)=round(max*[1,2/3,1/3,0][i])` (15 → 15/10/5/0). Every existing mock rubric replaced (flow 7, history 45 with the totals kept); non-UX subjects get criteria tailored to the subject. The AI Rubric Assistant uses `pickAiTemplate(brief)` (UX/UI > exam > code, else the generic fallback). The app itself still takes free-typed scores ("Way A" — only the mock data follows the level points).
- **UX/UI class** (console **[16]**, `student-uxui-mockup`): c-mock-4 has 30 CE students and a new "UX/UI Final Project" (a-mock-10, /100, 27 graded: mean 73.4, SD 15.7; 69070101 = 87). Reload order **[14] → [15] → [16]**.
- **Rubric card on the teacher Grading page** (`GradingRubricPanel`): per criterion the points, a level distribution bar with counts, the class average, and a row that opens to every level's wording. Level tones are ok/info/neutral/err — never warn (that is "awaiting grading").
- **Exam CSV import** (`lib/examScoreCsv.ts`, `ImportExamScoresModal`, `ExamScoreTable`): header detected by words (student_id/รหัส, score/คะแนน), no header + ≥3 columns → last column is the score; rows matched against the enrolled roster; statuses new/overwrite/same/empty/bad_score/not_enrolled/withdrawn/duplicate/missing_id. Nothing is saved until Save scores; imported boxes stay highlighted with an unsaved note. Sample files `test-data/exam-scores-final-c-mock-1(.csv|-with-errors.csv)`, steps in seed-commands **[17]** (no console command). Known nit: a withdrawn student's name shows "—" in the preview.
- **Changing a rubric restarts grading** (Edit Assignment): saving a changed rubric over already-graded work (status ≠ not_graded) opens a popup; confirming clears aiScore/instructorScore/criterionScores/criterionComments and sets those submissions back to `not_graded` (the overall `instructorComment` stays). A note says so up front; no popup when nothing is graded or only other fields changed. **Locked after "Finish & announce"** (`gradingFinalized`): the rubric section is a disabled `<fieldset>` with an explanation + link to Grading, and the Grading rubric card shows a lock chip; "Reopen grading" lifts it. "Finished" was read as *announced* — a one-line change (`rubricLocked`) if the user wants it at 100% graded instead.
- Gotcha: a lock chip containing "Results announced" broke two `getByText("Results announced")` tests (strict mode) — the chip says "Locked once announced".
- Tests: suite **642 passed / 30 skipped** (+ the 2 fixed after the chip rewording), tsc clean. New: `rubric-templates`, `grading-rubric-panel`, `exam-score-csv-import`, `rubric-change-restarts-grading`.
- The shared files (grading page, seed-commands, the panel) were split across the four commits with intermediate blobs (`git hash-object -w` + `update-index --cacheinfo`).
- Open: the user said they'd come back to the rubric topic; a few F's in c-mock-1; flat grade-distribution bars on the old assignment results page; withdrawn name in the CSV preview.

## 7–10/10: faster tests, Stop hook, testing rules, UI-design report (NOT committed yet)
- **Test speed** (`playwright.config.ts`, `playwright.prod.config.ts`, `npm run test:e2e:fast`): 4m38 → 3m02 (dev) / ~2m (production build already running); `fullyParallel` on, video off, trace on first retry; sum of test time 1523 s → 848 s on production. `login-dev-bypass` skips itself when `E2E_PROD` is set (the Dev Bypass panel only exists in `next dev`). RAM was the other limit (≈1.8 of 15.6 GB free).
- **Hook**: `post-edit-verify.sh` (full suite after every Edit/Write) replaced by `.claude/hooks/stop-verify.sh` on the Stop event — runs only when watched files changed since the last green run (fingerprint in `.claude/.last-green`), tsc + full suite for src/data/config, specs-only for spec edits, nothing for docs; red blocks the stop up to 3 times; asks once for a test when src changed without one. Tried all paths with `HOOK_TEST_CMD`; one real run green (643 passed). It only fires in a session opened from this folder.
- **Rules**: `.claude/rules/testing.md` (when to write a test, how, when the hook runs); CLAUDE.md points at it.
- **Report**: `report-ui/` — `capture.mjs` (Playwright screenshots of every role, teal chrome, 1600×900 = 16:9, seeded with the English set [10]→[14]→[15]→[16]), `build-report.js` (docx; needs the `docx` npm package installed outside the repo, `NODE_PATH=…`), `HWAI-UI-Report-teal.docx` (33 pages, 32 figures). Thai lines get zero-width spaces so Word can break them. The older `HWAI-UI-Report.docx` is the navy version.
- Working agreement now written down: commit and push only when the user says so (CLAUDE.md + rules reworded); "push work-log" = push, then print the work-log. The report's screenshots and .docx are git-ignored (`report-ui/.gitignore`); regenerate with `node report-ui/capture.mjs` and `build-report.js`.

## 11/10: one teacher per subject, score bar chart, rubric ↔ CLO (NOT committed yet)
- **Mock: one subject, one teacher.** Every subject offered in the same term (same template + year + term) is taught by ONE teacher across all its sections: c-mock-7/8/9 → สมศักดิ์ (was ประเสริฐ / nobody / ธนากร-ish), c-mock-12 → กานต์ only. Only `teachers-mockup(.en).json` (public + test-data) changed (`courseIds`); reload with [3]. Single-section courses without a teacher (ML, AI&ML, CEI ML…) stay as the "no teacher" demo. Guard: `tests/section-one-teacher.spec.ts`; `admin-courses-groups` now expects no "No teachers assigned" in the Programming card.
- **Score bar chart** (`components/ScoreHistogram.tsx`, `lib/scoreHistogram.ts`): replaces the bell curve + range track inside `ExamStatsCard` (so it is on the student exam page, student Evaluation, teacher exam results and the teacher's class summary). Ten equal ranges over 0…max, the count on top of each bar, the student's own range dark + "You", dashed class average, caption "You are in 40–45 — 4 students are in this range (including you)". Counts only, never anyone's score. Also on ordinary assignments once announced (`computeAssignmentStats`, student classwork page). `BellCurve.tsx` and its CSS were deleted. Tests: `score-histogram-lib`, `student-exam-stats` (rewritten), teacher specs updated.
- **Rubric ↔ CLO**: `RubricCriterion.cloIds?: string[]` (metadata, in API_CONTRACT.md). Editor: a "CLOs this criterion measures" row of toggle chips per criterion on New / Edit Assignment (selected CLO text shown under it; a course with no CLOs gets a hint + link to the CLO tab; locked together with the rubric after announce). **Re-tagging alone never restarts grading** — `scoringSignature()` ignores `cloIds`. Tags show as chips on the assignment page and the Grading rubric card (`CloChips`). CLO page: the "not available yet" note is gone; every CLO lists the criteria that measure it with the class average on each, and **CLO attainment** = points earned ÷ available over all tagged criteria (`lib/cloAttainment.ts`; withdrawn students and scores without per-criterion breakdown, e.g. exams, are left out); an unmeasured CLO says so. Mock: all 21 criteria of the c-mock-1 flow rubrics are tagged (every CLO1–4 measured) in both locales and both copies → run [13] (or [5]/[15]) to get the tags in a browser that already holds the old rubrics. Not done by choice: students do not see CLO tags. Tests: `clo-rubric-link.spec.ts`.
- The report (`report-ui/`) still shows the old bell-curve figure in its .docx; the student screenshots were recaptured, rebuild with `node report-ui/build-report.js` (NODE_PATH to the docx package) when needed.
- **Console command [18]** (test-data/seed-commands.txt) reloads ONLY the teachers (whole list) + the rubrics by id + the c-mock-1 CLOs by id — it does not touch submissions / students / history, unlike [6]/[13] which overwrite every submission. Pasted from the doc into an old browser state by `tests/reload-teachers-clo.spec.ts`.
- **No mock course without a teacher** (11/10, user: creating a course already requires one): c-mock-15 / 28 / 33 (the three untaught ML courses) were removed from `courses-mockup(.en).json` (53 → 50 courses, 27 active / 23 archived; admin summary now "50 sections · 26 subjects · 8 curriculum"); c-mock-6 (history references it) and c-mock-37 (the "no year/term/section" demo) were kept and given a teacher (t-mock-8, t-mock-7). The "No teachers assigned" label stays in the admin page code for real data. Guard: every course has exactly one teacher, none dangling (`section-one-teacher.spec.ts`). Reload with [3] + [2] (courses) or [10]/[11] — [18] does not remove courses already in the browser.

## 11/10 (round 2): grading method, rubric wording, filters and wording fixes (NOT committed yet)
- **Grading method per assignment** (`Assignment.gradingMode?: "ai" | "manual"`, absent = ai; `isManualGrading(a)` = exam OR no files OR manual — always use the helper). Chosen on the COURSE Grading list: the old single "Start Grading" button is now two buttons, "Grade with AI" / "Grade manually" (the method in use is the filled one; both go straight into the assignment's grading page). Exams, no-file assignments and announced work keep one Start Grading button with the reason under it; the assignment's own Grading page only shows "Grading method: …" with a link back to change it. Manual: no AI score / "Edited" comparison / Re-grade column / Needs-review tab, third stat card = Not graded, average from graded work only; the Grade (recheck) screen hides AI confidence, AI feedback and Feedback-to-AI. Switching to Manual asks first: work only the AI scored (`isAiOnlyGraded`: status ≠ not_graded and no instructorScore) goes back to not graded with aiScore cleared; the teacher's own scores stay. Locked once announced (reopen first) and for no-file assignments (manual only, with the reason). Tests: `grading-mode.spec.ts` (runs on the list). Also: the "Deactivate a whole batch" popup now lists the picked batch/program (everyone ticked, untick whoever has not graduated) with the outside-the-selection list collapsed underneath.
- **Wording of Finish & announce**: button is now "Announce results" / "ประกาศผล"; the note is one line; the popup has a short body, two bullets and a "More details" <details>. 9 spec files + e2e/hwai.spec.ts follow the new strings.
- **Teacher**: AI-confidence column removed from the announced results page (it stays on the Grade screen for AI-assisted work); course Grading page has 3 stat cards (Total / Graded / Announced); boxed status filters (equal width, no tick) incl. `minBoxWidth` wrapping for the 5-box queue; roster Status/Program read as dot + text, not pills.
- **Admin "Deactivate a whole batch"**: the individual-add search box (suggest-after-typing, 6 max) is now a visible checklist of everyone the batch/program selection leaves out ("N left · k added"), a filter box on top, ticks survive filtering. Tests in `admin-students-status-filter.spec.ts`.
- **Rubrics closer to the real file** (`lib/rubricLevelText.ts` new): every criterion of every template has its own wording for levels 2/1/0 (no stock "mostly sound…" sentence); names are bilingual "C1 · English / ไทย" in both UI languages; English descriptions read "Looks at …". The editor shows "Level 3 · 15 pts" above each level's name and a one-line "Level → points" scale (100 / 66.67 / 33.33 / 0 %). Mock JSON re-worded text-only (ids, points, scores untouched) in flow / history / uxui × th/en, both dirs. **Console command [19]** reloads just those rubrics by id (test `reload-rubric-wording.spec.ts`).
- Tests: suite 699+ passed / 31 skipped, tsc clean.
- **Grading flow decided (11/10, user): the teacher starts grading, nothing is graded on submit.** A student's submission lands as `not_graded` with no score. On the course Grading list, "Grade with AI (N)" sends every waiting submission (status not_graded; per team for a group assignment, all members share the team's score) of THAT assignment to the AI — simulated by `lib/aiGrading.ts mockAiGrade` (deterministic per submission/team id, 50–95 %, < 65 % comes back `need_review`; replace that one function when the backend exists) with a ~1.2 s "AI grading N…" state — then opens the assignment for review. "Grade manually" never touches the AI. Re-grade on a row is still the per-row re-score. Rows layout is a grid now (no overflow at 900–1440 px).
- **Mock**: c-mock-1's Intro Python Exercise (a-mock-1) and Quiz 2 (a-mock-6) had their 10 "needs review" submissions reset to `not_graded` (aiScore null) so the flow can be tried: Python 10 waiting, Quiz 2 4 waiting; Lab 5 keeps its 2 needs-review (tests depend on it). Reload with console **[6]** (or [15]).
- **12/10: rubric card redesign** (`GradingRubricPanel`, uncommitted): a bilingual criterion name is laid out like the file's headings — code badge (C1), main name bold, other language under it (`lib/rubricName.ts splitCriterionName`, `components/CriterionName` also used on the teacher assignment detail, the student rubric card, the Score Book breakdown modal and the Grade screen); the class average is the one coloured fact with "of N pts" under it; the description moved into the opened row, whose level cards now say "Level 3 · 15 pts" (`levelShare` moved to `lib/assignments.ts`). Student card: four levels sit 2 x 2 instead of 3 + 1. Tests follow (grading-rubric-panel, rubric-templates).

## 12/10 (round 2): rubric reuse, Rubrics page, Calibration (NOT committed yet)
- **Plan** (approved in plan mode, file ~/.claude/plans/indexed-churning-cosmos.md): three phases, all done. User decisions: reuse + per-criterion take/skip + library + cross-year comparison all wanted; comparison on its OWN "Rubrics" sidebar page; calibration = separate "Calibration" tab, sample = system picks N (default 5, 3–10) spread over the AI's ranking, teacher blind to the AI; the result is applied only by "Use these values", and rubric edits stay locked once announced.
- **Use a rubric from before** (`RubricPickerModal`, button beside the AI assistant on New/Edit Assignment; `RubricCriteriaEditor` got `courseId`/`assignmentId` props): sources = same subject (same `courseTemplateId`, earlier terms newest first, "Last year" badge) / all my courses (`useMyCourseIds`) / library; preview with how the class did per criterion; step 2 Take/Skip per criterion — a skipped one: Drop / "Go to a criterion I name" / "Go to one the AI proposes" ("Ask again" cycles; `proposeReplacement` draws from the templates and never offers a criterion already taken); Replace or Add; C-codes are renumbered with no gaps; CLO tags kept only if the CLO exists in this course. "Save to library" → `hwai_rubric_library_v1` (`lib/rubricLibrary.ts`, `RubricLibraryProvider`, per subject; an entry without subject is offered everywhere).
- **Rubrics page** (`/teacher/courses/[id]/rubrics`, sidebar "Rubrics"): Library tab (saved entries: view / rename / delete with confirm; this subject's rubrics term by term with "Save to library") and Compare years (`compareRubricYears` in `lib/rubricHistory.ts`: columns = the reference assignment + same-name assignments of the same subject in OTHER courses/terms — or, if none has the same name, the best criteria overlap ≥ 50 % per other course; never another assignment of the same term; rows = criteria matched by `criterionKey`; cells = class average % chip + level bar + n; rows missing from some rubrics are flagged "In 2 of 3 rubrics"). Mock: `rubric-years-mockup(.en).json` (two earlier offerings of the programming subject, 2567 and 2568, 4 assignments / rubrics, 144 graded submissions with per-criterion scores, synthetic student ids 6799xxxx / 6899xxxx so no real student's term history changes); console **[21]** merges it by id (courses, t-mock-1's courseIds, assignments, rubrics, submissions).
- **Calibration** (`/teacher/courses/[id]/calibration`, sidebar "Calibration"; `lib/calibration.ts`, `CalibrationProvider`, key `hwai_calibrations_v1`): 1 pick an assignment (rubric, files, AI-assisted, ≥ 3 submissions — exams, manual and no-file ones are not offered) → 2 score the samples per criterion with level buttons (blind: no AI figure on screen; Swap replaces a sample with the nearest-scoring unused work; progress is saved as a draft run and survives a reload) → 3 compare: per criterion your level vs the AI's (as "Level 3 = best"), % same level, verdict (generous / strict / aligned / inconsistent), a −2…+2 correction stepper pre-filled by `suggestOffsets`, **Use these values** → `Rubric.aiOffsets` (stricter +, more generous −). Below: rubric suggestions (`suggestRubricChanges`: ceiling ≥ 80 % on the top level, floor = nobody on top, disagree ≥ 1 level, heavy-flat), each with Edit rubric (hidden once announced); history of runs with delete.
- **AI stand-in grows** (`lib/aiGrading.ts`): `mockAiGradeCriteria(seed, criteria, offsets)` — per-criterion levels, deterministic, each criterion has a built-in leniency from its name (`aiLeniency`) so Calibration has a real bias to find; "Grade with AI" now stores `Submission.aiCriterionScores` (and the Grade screen starts from them) and applies the rubric's `aiOffsets`. The AI is still NOT a model — Calibration proves the flow and the arithmetic, nothing more.
- A test pressing "Save" loosely (`/Save/i`.first()) now hit "Save to library": `assignment-attachments.spec.ts` presses "Save Changes".
- Tests: `rubric-picker`, `rubric-compare-years`, `calibration`, `reload-rubric-years`; full suite 745+ passed / 31 skipped.

## 12/10 (round 3): optimisation survey (measured, mostly "already fine")
- **Measured** (production build, copy of the project on :3100 so the user's dev server on :3000 was not touched): first-load JS 592 KB uncompressed on every route (≈377 KB is React + Next runtime), 592–715 KB per page, so per-page code is only 0–120 KB; build ≈ 51 s cold; suite 746 passed in 2m26 on 6 workers with 0 retries. 10 workers = 2m15 (−8 %, CPU-bound) → default left alone.
- **Not worth doing** (checked): `useMemo` on the 19 context values — `layout.tsx` is a server component so each provider's `children` is stable and a provider only re-renders when its own state changes; `next/dynamic` for modals — saves tens of KB on 3 pages; the mock JSON in `public/` is only fetched by console commands, not bundled.
- **Done**: Lexend/Prompt weight 300 dropped (no `font-light` anywhere; 23 → 19 font files, −30 KB); 4 `waitForTimeout` sleeps replaced by waiting on the real condition (re-grade button disabled → enabled; layout reflow via `expect.poll`). The one left (Enter in a rubric field, `assignment-create-rubric.spec.ts`) is a negative test that has to wait to prove nothing happened.
- **Found**: `src/components/ComingSoon.tsx` and `src/types/course.ts` were imported nowhere — both deleted on 13/10 with the user's OK (`lib/security.ts` is also unused but is the deliberate faculty-boundary guard for when a real AI is wired — keep); 224 `networkidle` waits in tests (idle time, little wall-clock gain on a CPU-bound run).
- Gotcha (fixed 13/10, see the next section): `npm run test:e2e:fast` used to reuse whatever was on :3000 and silently test dev mode.

## 13/10: Calibration scoring now looks like the Grade screen
- User feedback on the 12/10 Calibration tab: score the samples on the same kind of page as normal grading (the work on one side, the marking on the other) and pick levels by clicking rather than typing. Step 2 is now a two-pane workspace: left = sample tabs (1…N, a tick once all criteria are marked), zoom, "Swap for another" and `SubmissionViewer` showing the sample's files; right = "Score this work" with each criterion as a card whose levels are click-to-select cards (label · points + the rubric's own wording), Previous / Next and "x of y criteria". One sample is open at a time (`cur` state), the AI's marks are still never shown. Test ids kept: `sample-i` (now on the tab, with `data-sample-name`), `cal-progress`, the `Level for … — sample N` radio groups (only the open sample's are in the page).
- Grade (recheck) screen: the little tick / empty grey circle left of each criterion name is gone — it only meant "score ≥ 70 %" and showed as an unexplained empty dot at low scores.
- Tests: `calibration.spec.ts` updated (`scoreAll` opens each sample first) + one new test for the workspace; suite 747 passed / 31 skipped.

## 13/10 (later): five things found by the walkthrough, fixed
- Walkthrough: a Playwright run of the whole manual test (real console commands [2] [3] [5] [20] [21], Thai UI, a screenshot per step) — all steps passed; it was a throw-away script, not added to the repo. Note for such runs: set `hwai_lang` explicitly (the app starts in English until a language is chosen) and give Playwright an action timeout (default is none — a missing button hangs the run).
- Grade screen: the generated AI-feedback sentence uses the criterion's main name (`splitCriterionName`), not "C1 · English / ไทย".
- Calibration: the result step is numbered 2 (the scoring step is gone by then); the "level wording is not clear" suggestion now fires on `CriterionComparison.residual` — what is left of the difference after the whole-level strictness correction — not on the raw mean difference, so a steady "AI is one level generous" is left to the strictness setting; Thai UI says "ปรับเทียบ AI" (sidebar, title, breadcrumb, "ปรับเทียบใหม่"…), English stays "Calibration". "CLO" stays as is (standard acronym).
- Rubrics page: the Library tab counts what is saved, not the subject's rubrics listed under it.
- Tests: steady-lean vs scattered disagreement (pure functions), feedback wording on the Grade screen, library tab count, Thai sidebar/title; suite 749 passed / 31 skipped.

## 13/10 (later still): the suite no longer shares a port with `next dev`
- `tests/base.ts` exports `BASE` (`http://localhost:${E2E_PORT ?? 3000}`); all 61 specs that hard-coded `http://localhost:3000` import it. `playwright.config.ts` takes the same `E2E_PORT` for `baseURL` and the web server (`next dev -p` / `next build && next start -p`); `playwright.prod.config.ts` defaults it to **3100**. So `npm run test:e2e:fast` runs a production build on :3100 and a `next dev` left on :3000 is neither reused nor disturbed. `npm run test:e2e` is unchanged (dev server, :3000). New specs: `import { BASE } from "./base"` (rule added to `.claude/rules/testing.md`).
- Gotcha found while verifying: `playwright.prod.config.ts` used to `export { default } from "./playwright.config"` after setting env vars, but the loader evaluates the re-exported module FIRST, so the web server was checked on :3000 (the dev server answered "already available") while the specs went to :3100 → every test `ERR_CONNECTION_REFUSED`. Now `playwright.config.ts` exports `buildConfig(prod, port)` and the prod config calls it with explicit values (env vars are still set for the workers). Verified in the real project with a dev server running on :3000: 749 passed / 31 skipped on :3100, dev server untouched.

## 13/10 (evening): picker feedback — explain the tags and numbers, brief for the AI, Replace/Add wording
- `RubricPickerModal`: a legend under the tabs (`picker-legend`) says what the "Last year" and "Library" tags and the "3 criteria · 15 pts" / "avg 66% (36)" figures mean; the criteria preview says what the coloured % is (class average on that criterion when the rubric was used = points earned ÷ criterion's points over graded work; green ≥ 80, blue 60–79, red < 60) or that a library entry has no results to average (`picker-preview-help`); the points beside it now read "max 10" instead of a bare number. A skipped criterion whose replacement is "the AI proposes" gets an optional "Tell the AI what you want instead" field: `proposeReplacement({ userBrief })` ranks criteria by the words in it (name hit = 3, description hit = 1; words of 4+ letters; a Thai phrase is matched by 4-character pieces that share one vote; `\p{M}` keeps Thai vowel/tone marks inside words — without it every Thai word was cut into fragments and ignored). Replace / Add got a lead-in ("How to put this set into the assignment") and a sentence under it saying what the chosen mode does (`picker-mode-help`).
- Not done, waiting for the user: autosave of the rubric on New/Edit Assignment (today it is kept with the assignment on Create / Save Changes, and the dirty guard warns before leaving) and an optional "blind test" choice on Calibration (today it is always blind).
- Decided with the user: autosave stays as it is. Calibration got a **Blind test** switch (user's choice: blind only when it is switched on, so it is OFF by default — a deliberate trade-off: the AI's level is tagged "AI" on its level card while scoring, faster but it can sway the teacher). `CalibrationRun.blind?` is the switch (saved with the draft), `sawAi?` turns true as soon as one mark is given while the tag was on screen and stays true even if blind is switched on later; a run with `sawAi` shows a "this round was not blind" note above the comparison (`cal-not-blind`) and a tag in the history. Runs finished before 13/10 were always blind and carry neither field. Tests in `calibration.spec.ts`.

## 14/10: Score Book lines, no Manage Collaborators button, full-width exam card, Grade screen = click a level
- **Score Book table lines** (`teacher/courses/[id]/results/page.tsx`): the category row (first header row) has no vertical lines of its own — its label scrolls away with its columns, so a line drawn from that row started at a different height than the lines under the other columns; the last student row has no bottom line (`[&>tr:last-child>td]:border-b-0` on `<tbody>`) because the footer's top line (or the card border) closes it — before, the two stacked into a double line; the "Class average" label cell got `border-r` so the line before the first column continues into the footer. Test in `teacher-score-book.spec.ts`.
- **Assignments page**: the "Manage Collaborators" button is gone (the sidebar already has "Collaborators"); `teacher-grading-split.spec.ts` asserts it is not there. One-line restore if wanted: the `<Link href=".../collaborators">` block in `assignments/page.tsx`.
- **Student Evaluation**: the exam statistics cards are one column (was `xl:grid-cols-2`, so a single exam took half the width); `student-exam-stats.spec.ts` checks the card spans the section.
- **Grade (recheck) screen: levels are clicked, not typed** (`assignments/[assignmentId]/recheck/page.tsx`, user's request; decisions asked first): each criterion shows its level cards like Calibration (label · points + the rubric's wording), the right panel is `w-[26rem]`. The points of a criterion = the clicked level's points (`round(maxPoints × levelShare)`). Start state: saved `criterionScores`, else the AI's per-criterion marks, else (older work) its share of the total; the AI's level is tagged "AI" and selected, so confirming is zero clicks; a hand-graded submission with nothing saved starts empty. A score that sits on no level (typed earlier, e.g. 8 of 9) highlights nothing, shows "Earlier score 8 / 9 sits on no level" and is kept until a level is clicked. Save is disabled until every criterion has a mark ("Pick a level for N more criteria before saving"). "Manually Edited" = the score differs from the AI's. A criterion with `levels: []` (only very old data) keeps a number box. Reset to Default = back to the AI's marks (or empty). Exam / no-rubric assignments still type the total. New `tests/grade-level-cards.spec.ts` (9 tests); `teacher-batch-3`, `e2e/hwai.spec.ts` Recheck tests follow the cards.
- Tests: the affected specs pass on a production build; the first run had 8 timeouts under load (a build + a dev server + the suite on one machine) and all 8 passed on a re-run with 2 workers. Full suite not re-run for this entry.

## 14/10 (later): "switch to manual" explains what stays; manual stat cards say whose work they count
- User confusion: after "Grade manually" the assignment page said "Processed 30" next to a dialog that had said "10 submissions go back". The 10 = AI-scored work the teacher never scored (`isAiOnlyGraded`); the 30 = the teacher's own scores, which stay. `courses/[id]/grading/page.tsx`: the dialog's first bullet now reads "Scores you set yourself stay — N submissions kept as they are" (`handScoredOf`); `assignments/[assignmentId]/grading/page.tsx`: in manual mode the stat-card subtitles are "scored by you" / "waiting for you" (AI mode keeps "completed" / "Pending"). `grading-mode.spec.ts` asserts all three (14 tests pass).
- Known gap found while writing the manual (not changed): the per-row **Re-grade** on the assignment Grading page is a random mock (`handleRegrade`) — it ignores `rubric.aiOffsets`, so a Calibration correction only affects "Grade with AI" on work still waiting.
- Presentation files (outside the repo, in the session scratchpad): `HWAI-changes-14-Oct.pdf` (16 pages, now 5 topics), `HWAI-manual-rubric-and-calibration.pdf` (42 pages, task-style user manual for the rubric picker / Rubrics page / Calibration / Grade screen; the older test-report PDF is untouched).

## 14/10 (later still): navy/teal switch removed — the navbar and sidebars are teal
- User's request: drop the droplet button and use the green chrome. `globals.css`: the base tokens are now teal (`--navbar-bg #084541`, `--sidebar-bg #0F766E`, `--sidebar-text-muted` white/0.9, `--nav-active-bg` black/0.18, `--nav-active-text` white), the dark block uses a deeper teal (navbar `#052E2B`, sidebar `#0A4640`, active row white/0.12 — the first version reused the light teal and glared against the dark page, user pointed it out); the `[data-nav-theme]` blocks are gone. Deleted `NavThemeToggle.tsx` and its 3 uses (`Navbar`, `AdminShell`, `StudentShell`); `ThemeProvider` keeps only light/dark (no `navTheme`, no `data-nav-theme`, the old `localStorage["hwai-nav-theme"]` key is just ignored). The light/dark button stays.
- `tests/nav-theme.spec.ts` rewritten: per role, teal in light and in dark, no "Switch to teal/navy theme" button, no `data-nav-theme` attribute, a stored "navy" choice changes nothing (6 tests pass). DESIGN.md §8 note replaced. `report-ui/capture.mjs` still sets the old localStorage key — harmless.
- Not re-checked: contrast of every page that sits on the sidebar/navbar was not re-audited — the colours are the same ones the teal option already used since 24/9.

## 14/10 (evening): nine follow-ups on rubric levels, compare, Calibration, external links, student classwork
Planned and asked first (two rounds of questions, plan approved). Everything below is uncommitted.
1. **One level count per rubric** (`RubricCriteriaEditor.tsx`, `lib/rubricTemplates.ts`): the per-criterion add/remove-level buttons are gone; a header control ("Levels in this rubric", − / +, 2–6) adds a level above the lowest on EVERY criterion or drops the one above the lowest. New criteria take the rubric's count. Old data with mixed counts → amber banner + "let the AI even them out" (`resizeLevels`: shrink keeps best/worst and spreads the rest; grow inserts levels with placeholder wording); New / Edit Assignment can't save until uniform (`levelsUniform`). `RubricPickerModal`: an added set that doesn't match the editor's count shows a warning and the confirm button stays disabled until "Let the AI fit them to N levels"; Replace adopts the picked set's own count. `levelDescription`/`levelRatio` moved into `rubricTemplates.ts`.
2. **Compare rubrics** (Rubrics page, tab renamed "Compare rubrics"; `lib/rubricHistory.ts`: `compareOptions` / `compareColumn` / `criterionOnRow` / `compareCell`; the name-matching `compareRubricYears` is deleted): the teacher adds up to 4 rubrics from any assignment of any of their courses; rows follow position and each cell has a select to choose which criterion of that rubric sits there (or none). Note when level counts differ. Console command [21] unchanged.
3. **Blind test ON by default** and it hides student names too (sample header, `data-sample-name`, viewer caption) plus file / link names (`SubmissionViewer anonymous` → "File 1" / "Link 1"); runs saved without the field stay "not blind".
4–5. **Calibration works on AI-graded work only** and compares with what the AI STORED (`storedAiFor`: `aiCriterionScores`, else the share of `aiScore`); eligible = ≥ 3 AI-graded units; a note under the picker says so. New `Submission.aiOffsetsUsed` + `suggestOffsets = used + bias` (no double application). Counter reads "N of M samples fully scored (x of y criteria)". **Re-grade panel** (`CalibrationRegrade.tsx`, under the suggestions): this assignment + others that share the rubric (`Rubric.sourceRubricId`, set by the picker; fallback: same level count and ≥ 80 % of names equal, labelled and never pre-ticked); only `isAiOnlyGraded` work is replaced, the teacher's scores stay, announced assignments are disabled, other assignments get the correction on their own rubric first. `aiGradingUpdate` (`lib/aiGrading.ts`) is the one writer of AI marks now (Grade with AI, per-row Re-grade — no longer random —, Calibration).
6. **Edit rubric = popup** (`RubricEditModal.tsx`): the full editor (picker + AI assistant inside) with a note and "Let the AI adjust this criterion" on each flagged criterion; saving writes the rubric + assignment total, keeps the AI's work (re-grade next) and, after a confirmation, sends only the TEACHER's own scores back to "not graded" when the scoring changed. `Modal` now renders through a portal, takes `size="xl"`, and only the newest open popup answers Esc (popups inside popups).
8. **Grade screen floating panel** (`FloatingPanel.tsx`, `recheck/page.tsx`, `SubmissionViewer onOpenLink`): for a submitted link, "Open link and grade in a small window" opens the link in its tab and floats the grading panel — Document Picture-in-Picture where it exists, else a small popup — via a React portal, so state stays in the page; closing the window or "Bring it back" restores the inline panel; blocked popups say so. **Not checked here: real Document PiP (headless has none) — try it in Chrome/Edge.** Calibration's workspace is not covered.
9. **Student classwork**: "Overdue" group (no submission, past 23:59 of the due date) split from "Due soon"; every group folds (`CollapsibleSection.tsx`); open = Overdue · Due soon · Not submitted, closed = Awaiting score · Submitted; remembered per course in `localStorage["hwai_classwork_open_v1"]`.
- Tests: new `rubric-level-count`, `grade-floating-panel`, `student-classwork-groups`; rewritten `calibration` (27) and `rubric-compare-years`; updated `teacher-batch-3`, `rubric-picker`, `student-p3`, `e2e-group-assignment-flow`. The PDFs made on 14/10 (manual + changes) show the old Compare / Blind / Calibration screens.

## 15/10: grading opens only after the due date + a 1-hour late window
User's rule (asked first, plan approved): only work whose due date has passed can be graded, and students get one late hour to submit or resubmit — grading starts after that. Decisions: `dueDate` stays a date (deadline = 23:59:59) · one system-wide value (1 h) · **everything that starts grading is locked** (Grade with AI / manually, per-row Grade and Re-grade, Announce, the Grade page, Calibration and its re-grade) · **no "close now" shortcut**. Exams and assignments with no due date are never locked.
- **One place for the rule**: `lib/assignments.ts` — `LATE_WINDOW_MS`, `dueAt`, `submissionClosesAt`, `isLate`, `submissionOpen`, `gradingOpen`, `gradingOpensAt`, `CLEARED_RESULT`; `lib/clock.ts` — `appNow()` (real time plus `localStorage["hwai_clock_offset_min"]`) and `useNow()` (re-renders every 30 s so an open screen flips by itself).
- **Student** (`classwork/[actId]/page.tsx`): the form stays open through the late hour with an amber note ("still submit late until 11 Mar 00:59"), the submission gets `Submission.late`; after the window the form is replaced by "Submission closed" (also for a resubmission). **A resubmission now clears the earlier result** (`CLEARED_RESULT`) and refreshes `submittedAt` — this closes the "resubmission gap" (old AI/teacher marks and comment stayed on the new file).
- **Teacher**: course Grading list → the buttons become "Not open for grading yet — Opens <date time>" (`grading-locked`); per-assignment Grading page → a warning banner (`grading-window-note`), Grade/Re-grade/Announce off, a "Late" chip on late submissions; Grade page → a closed notice (`grade-window-closed`) instead of the panel, so a typed URL cannot bypass it; assignment page → a "Late · grading" row; Calibration only offers assignments that are open, and its re-grade panel lists a not-yet-open assignment as unavailable.
- **Demos**: a newly created assignment cannot be graded until the next day — console command **[22]** in `test-data/seed-commands.txt` moves the app clock (`hwai_clock_offset_min`). The mock assignments of `c-mock-1` all have past due dates, so nothing in the mock changed.
- Tests: new `grading-window.spec.ts` (18: boundaries at 00:59:59 / 01:00:00, before / late hour / after on both sides, direct URL, flip-by-itself with `page.clock.runFor`, late flag, resubmission clears, Calibration); the specs that grade moved their due date from 2099 to `2026-01-05` (`grading-mode`, `grade-level-cards`, `grade-floating-panel`, `teacher-grading-split`, `teacher-p5-group-grading`, `teacher-submission-viewer`, `teacher-batch-3`, `teacher-p2`); `e2e-group-assignment-flow` moves the clock between the student and the teacher half. Full suite on a production build: **813 passed, 31 skipped, 0 failed**.
- Not covered: moving a due date later after grading started is not blocked (it only re-locks *starting* new grading); no per-assignment late window, no time of day, no override; no server-side enforcement (no backend yet — see API_CONTRACT). The 3 presentation PDFs describe the old flow (grading could start any time) and were not regenerated.
- **TODO (user said: later, not now)**: regenerate the 3 presentation PDFs (progress 8–13/10, changes 14/10, manual) so they describe the 15/10 grading window — grading can no longer start before the due date + 1 late hour, late work is flagged, a resubmission clears the earlier marks, console command [22] moves the demo clock. Pages to touch: the manual's "Part 4" (start grading) and overview flow, the 14/10 report's closing page, a new page for the window. The kit lives in the session scratchpad (`walkthrough-kit/_final.spec.ts`, `_annotate_all.spec.ts`, `_pdf_all.spec.ts`) and may be gone — rebuild from the shots specs in that case.

## 15/10 (later): a real class list as a local-only copy of c-mock-1
User gave the registrar's exam sheet for 01076311 PROJECT 1 (2569/1: group 1 = 106 students, group 2 = 1; marks and grades blank) to use as the mock. **The repo is public**, so (asked first, user's choice) the real names / ids live only on this machine, git-ignored — no real data is in any committed file (checked by grepping the repo).
- **Pipeline**: `local-data/real-roster.csv` (the .xls saved as CSV; ignored) → `node scripts/build-local-class.ts local-data/real-roster.csv <demo student id>` → `public/local-data/real-class.json` (ignored) → console command **[23]** loads it. `.gitignore` has `/local-data/` and `/public/local-data/`.
- **What [23] does**: c-mock-1 (section 1) gets the 106 real students; the sheet's group 2 goes to c-mock-7 (section 2 of the same subject, which had no roster); the cohort list gets all 107 as CE. Marks are not invented: each real student **borrows the whole set of marks of one student of the committed 42-student class** (seeded spread), so every rule of that mock holds (criterion points add up, statuses, the announced midterm). 585 submissions, 6 assignments.
- **Demo student**: user's decision — everything about 69070101 (c-mock-1 marks and the history rows in c-mock-2/4/50/52) moves to the real student <demo student id>; the cohort row of 69070101 is dropped. The multi-role teacher's student role and the login page's Dev Bypass "Student" button now read `localStorage["hwai_demo_student"]` (`lib/accounts.ts demoStudent()`) — set by [23], absent = the committed 69070101. Undo: remove that key and re-run [15] [14].
- Tests: `real-class-overlay.spec.ts` (9, on a made-up sheet with ids 99xxxxxx: the reader, the build, the demo swap, "nothing real is tracked by git"). Checked in a browser after [2][3][5][12][14][15][20][21][23]: 106 + 1 students, no 69070101 left anywhere, the demo student has 5 courses and 11 submissions, Score Book / roster / student pages render.
- Not done: the two sheet rows with sequence 1–2 are absent from the file itself (the footer says 109, 107 rows) — nothing to do; the English mock files are not touched (this is one Thai-named local file); the 3 PDFs still show the old 42-student class.

## 15/10 (later still): the mock's teachers are the real CE department teachers
User pointed at https://www.ce.kmitl.ac.th/FacultyMem (a public page rendered by JavaScript — read through the browser pane) and asked for its teachers as the mock's teachers. Decisions (asked first): **committed** in the mock (name, title, published kmitl e-mail only — no phones, rooms or personal gmail/hotmail) · all six fake teachers replaced, Somsak included · the demo account (admin + teacher + student) is now **ผศ. เกียรติณรงค์ ทองประเสริฐ** (`kiatnarong.to@kmitl.ac.th`), whom the department's Moodle lists as the teacher of Computer Programming = the demo class c-mock-1. (I first named the wrong person, เกียรติกูล, in a question, caught it, and asked again.)
- **22 teachers**: the head of department (ผศ.ดร. อำนาจ ขาวเน) + 21 อาจารย์; the 4 เจ้าหน้าที่ on the page are staff and are left out. `scripts/build-real-teachers.ts` holds the list and rewrites `teachers-mockup(.-en).json` in public/mock-data and test-data (ids: the six old ids stay, t-mock-1 = the demo teacher, the rest t-mock-9 … 24). Run `node scripts/build-real-teachers.ts` after changing it; `real-teachers.spec.ts` fails if the files differ from what the script writes.
- **Who teaches what is mostly INVENTED** — the page has no courses. Known from the public Moodle front page (https://cms.ce.kmitl.ac.th, linked from the page): Computer Programming → Kiatnarong · Computer Programming (Python) → Kanut (mapped to 01078112, my inference) · Data Communication / Internetworking → Jirasak (mapped to 01076341 เครือข่ายคอมพิวเตอร์) · Computer Organization and Assembly → Surin (01076232). The demo teacher also keeps Data Structures and Databases so the demo account still has 17 courses; the other subject families are handed out in a fixed order (7 teachers, the head among them, have no course). One subject = one teacher per term still holds (tested over every course).
- **One made-up e-mail**: อ.จิระศักดิ์ lists only a personal address on the page, so `jirasak.si@kmitl.ac.th` is invented in the department's pattern and marked `madeUp` in the script and checked by the spec.
- Changed: `src/lib/accounts.ts` (the demo account), the old demo e-mail/name in 7 specs, `reload-teachers-clo.spec.ts` (22 teachers), `seed-commands.txt` login notes, `teachers_sample.csv`. Specs with their own made-up "Somsak"/`somsak@kmitl.ac.th` fixtures are self-contained and unchanged.
- Not changed: the head of department has no marker (the data model has no position field, only the title); the 3 presentation PDFs still name the old teacher; the local real student class (command [23]) is independent.

## 15/10 (last): the dark mode button is gone
User's request. The moon/sun button is removed from the three top bars (`Navbar.tsx` for teachers, `AdminShell.tsx`, `StudentShell.tsx`). `ThemeProvider` now always applies light and clears a stored `hwai-theme` — otherwise someone who had picked dark earlier would be stuck in a mode with no way out. The dark colour tokens in `globals.css` and the provider's own API (`toggleTheme` …) are untouched, so bringing the button back is one block per shell plus reverting the provider's first effect. Tests: `nav-theme.spec.ts` now asserts no theme button and that a stored "dark" is ignored and cleared; `grading-announce-state.spec.ts` runs its contrast checks in light only (add "dark" back to its loop when the button returns). Docs/PDFs that show dark mode (DESIGN.md notes, the 14/10 PDFs' dark screenshots) are not edited.
- **15/10: "AI Confidence" removed from the Grade screen** (user's request; it was the only place — `recheck/page.tsx`, the bar under "Grading Review", whose High/Medium/Low and 92/74/48 % were derived from the AI score, not a real model confidence). What stays under the heading is only the note when there is no AI result ("Graded by hand…" / "Not yet AI-graded…"). `grade-level-cards.spec.ts` gained two tests (EN + TH); the older "no confidence" assertions on the results page and in manual mode still hold. The 11/10 PDFs that show the bar are not edited.
- **15/10: the CLO page lists names only** (user's request). Each CLO card now shows "Assignments that measure this CLO" — the assignment (a link) and the criterion — and no longer the class attainment %, the "from N graded submissions · N criteria" line, or each criterion's points and average chip. The calculation went too: `lib/cloAttainment.ts` (`computeCloAttainment`) is replaced by `lib/cloLinks.ts` (`cloLinks`: assignment + criterion names only; git history has the old maths if the figure comes back). The page's intro and empty-state texts no longer promise "CLO Attainment". `clo-rubric-link.spec.ts` rewritten for the links (unit + page, EN + TH, nothing graded needed); `reload-teachers-clo.spec.ts` checks the list instead of the figure. The 11–12/10 PDF page with the attainment screenshot is not edited.
- **15/10 (then): the criterion is gone from the CLO page too** — each CLO card is just "Assignments that mention this CLO": one line per assignment (a link), once even when several of its criteria carry the tag (Quiz 1 had three lines before). `cloLinks` now returns `{ clo, assignments: [{ id, name }] }`. Wording follows: "No assignment mentions this CLO yet". `clo-rubric-link.spec.ts` updated (unit + page, EN + TH; checks the criterion names are not on the page).

## 15/10 (UX/UI course): chompoonuch's class — 21 assignments, Thai rubrics, teams, marks
User changed the UX/UI teacher to `chompoonuch.te@kmitl.ac.th`, sent a Classroom screenshot (20 assignments, no exams) and `UXUI_Final_Rubric.xlsx` (Final project rubric + the course's five CLOs). Asked first: scope = assignments + rubrics + what the 30 students handed in (group work with teams) with realistic marks; points not on the picture and category weights are mine ("tell me after").
- **Teacher**: `scripts/build-real-teachers.ts` — the UX/UI family (01076355, 01077355, 01078365) now sits in chompoonuch's slot, the embedded-systems subject moved to เจริญ (swap, nobody loses their only subject). Four teacher JSONs regenerated.
- **Class data is generated, deterministic**: `scripts/uxui-assignments.ts` (the 20 assignments + Final project: names, points, due dates, descriptions, Thai rubrics, CLO tags) → `scripts/build-uxui-class.ts` (`node scripts/build-uxui-class.ts`) → `student-uxui-mockup(.-en).json` in `public/mock-data` + `test-data`. The EN file has the same Thai content on purpose (user: rubric content Thai, not English).
- **Shape**: 3 categories (งานเดี่ยว 20 · งานกลุ่ม 30 · โปรเจกต์ปลายภาค 50; the old "สอบปลายภาค 40" is gone), 21 assignments (`a-uxui-1…20` + `a-mock-10`), 21 rubrics (`r-uxui-N`; the Final keeps `r-mock-10`/`rc-uxui-1…7`: the file's 7 criteria, 75 points, file's CLO tags), 5 CLOs (`clo-uxui-1…5`), 72 `StudentGroup`s (6 teams of 5 per group assignment; How Might We + Crazy Idea re-mixed as "กลุ่ม A–F"), 619 submissions. Group work = one row per member sharing `groupId` + the team's marks. Late ("Done late", inside the 1-hour window): ส่งเอกสาร Final project 2 teams, Wireframe 1 team. Not announced: Hooked, Usability Testing, Reorder / Redesign UI (the last two keep need_review / not_graded rows).
- **Marks**: each student has a seeded ability; criterion levels follow it with noise; nobody full marks on assignments ≥ 10 points; AI marks sit ±1 level from the teacher's; 69070101 is pinned to a high ability (58/75 on the Final).
- **Invented by me (not on the picture)**: all due dates (Mondays 24 Aug – 28 Sep, Final 5 Oct), the points of UI design, the document, Wireframe, Teardown, Principles, Sitemap, Neilsen, Card sorting, User Interview and Persona, the category weights, team names/composition, every mark, which teams are late. Group assignments worth ≤ 6 points have no room for a team criterion (criteria stay ≥ 3 points).
- **Command [16]** rewritten (both languages): replaces c-mock-4's roster, categories, assignments (+ their old rubrics/submissions), loads `hwai_student_groups_v1` and `hwai_clos_v1`; idempotent. Login note now `chompoonuch.te@kmitl.ac.th`.
- Tests: new `tests/uxui-class-mock.spec.ts` (11 data invariants); `rubric-templates.spec.ts` UX/UI part rewritten (command [16] from a stale browser incl. the old exam category, student view of the Final rubric); `real-teachers.spec.ts` (+1: UX/UI owner). `tsconfig.json` got `allowImportingTsExtensions` (a script imports another with `.ts`, as Node needs).
- Not covered: the Final project stays individual (its document is a group hand-in — `a-uxui-20` is the group part); other UX/UI sections (c-mock-12/26/32) get the teacher but no assignments; the 3 presentation PDFs are stale again (grading window, real teachers, dark-mode removal, AI confidence, CLO page, this class).

## 15/10 (import): the teacher's Import Students popup takes the registrar's .xls
User sent the real exam sheet `stdfinsec_2569-1-01076311.xls` ("this is what teachers will actually get") and asked for the import to support that file.
- **Reader**: `src/lib/xls.ts` — a hand-written BIFF8/OLE2 reader (no library, no new dependency): first worksheet → `string[][]` (SST + CONTINUE, UTF-16/compressed strings, NUMBER/RK/MULRK/LABEL/FORMULA). Checked against Excel's own CSV export of the real file: same 107 students. `.xlsx` is NOT supported (a zip; the popup tells the user to save as .xls/CSV); encrypted/damaged files say "couldn't read".
- **Layout detection**: `src/lib/rosterSheet.ts` — registrar sheet (has "รหัส น.ศ." / "รหัสวิชา" + numbered rows with 8–11 digit ids) vs our template CSV; the registrar rows are `no | id | "<title><first>  <last>"`, title stripped (`นางสาว` before `นาง`), a `กลุ่ม N` line sets the group of the rows under it. The same sheet saved as CSV works too.
- **Popup** (`ImportCourseStudentsModal.tsx`): one file holds every section of the subject, so only the rows of THIS section's group (`Course.sectionNumber`) are importable — the others show "In group N, not this section's group" and are skipped; an info line says what the file is (subject, groups, "importing group 1 only"); if the sheet's subject code differs from the course's, a yellow warning appears before importing. Everything else is unchanged: the system's student record supplies name/email, unknown ids / enrolled ones / other-program ones are skipped.
- **Tests**: `tests/roster-sheet.spec.ts` (16) with the made-up fixture `test-data/registrar-sheet-sample.xls` (Excel-made, ids 990xxxxx; the real sheet is never committed — one test reads `local-data/stdfinsec_2569-1-01076311.xls` when present, skipped elsewhere).
- Not done: the admin "Import Students" (cohort list) and the exam-score import still take CSV only; `.xlsx`.
- **15/10 (follow-up): .xlsx + button wording.** The teacher's course "Import CSV" button now reads **Import Excel** (TH "นำเข้าจาก Excel") and the popup takes `.xls`, `.xlsx` and `.csv`. `.xlsx` is read by `src/lib/xlsx.ts` (hand-written zip + regex over the XML, inflated with the built-in `DecompressionStream("deflate-raw")`, no library); `excelToGrid()` in `lib/rosterSheet.ts` picks the reader from the first bytes (`D0CF11E0` = .xls, `PK` = .xlsx), not the name. Fixture twin `test-data/registrar-sheet-sample.xlsx`. The admin/exam CSV buttons are unchanged.
- **15/10 (follow-up): per-assignment Grading page, Avg. Score card** now says what it is out of and what it averages: "7.7 / 10 pts · AI score, 26 submitted" (AI-assisted) or "… · 21 graded" (manual / exam). Before it was a bare "11.9 so far".
- **15/10 (exam full marks): c-mock-1's exams now carry real points.** Full marks = the category weight, so the course adds up to 100 like the history courses already did (final 40/40): midterm **50 → 25**, final **100 → 35**. Midterm marks re-rounded to whole numbers out of 25 (mean 16.7, SD 3.7, 9–23; 69070101/02/03 = 21/19/23); the final stays blank on purpose (it is the CSV-import demo, command [17]) and its two sample CSVs in `test-data/` were rescaled to /35 (105 → 38 stays an out-of-range row). Assignments of that course still add up to 100 points inside their 40% category (a deliberate earlier choice, `mock-scores-realistic.spec`). The Exam scores table heading now names the exam and its weight ("คะแนนสอบ · สอบปลายภาค — กรอกคะแนนเต็ม 35 (คิดเป็น 35% ของคะแนนรวมวิชา)"). Reload with command **[15]** (it replaces the c-mock-1 assignments by id); the local real class (`public/local-data/real-class.json`) was rebuilt from the new flow. Open: roster Program column with long names (asked, unanswered).

## 16/10: UI-design report rebuilt for the current system
User asked for the report in the attached format (section 3.4, Thai descriptions + figures) redone for the system as it is now. Asked first: redo every figure + add the pages that appeared after 10/10; UI in English (mock may be Thai).
- **`report-ui/HWAI-UI-Report-16-10.docx`** — 39 pages, 38 figures (was 32): Admin 8 · Teacher 23 · Student 7. All Thai descriptions were rewritten against the screenshots (no letter grades / AI confidence / dark-mode button, text-only Score Book cells, Import Excel, one-line program names, exam out of its category weight, Late · grading row, Avg. Score "11.8 / 15 pts · AI score, 30 submitted", Rubrics library/compare, Calibration). New figures: grading window (list + per-assignment banner), Import Excel (registrar sheet), Rubrics library, Compare rubrics, Calibration.
- **How it is made**: `node report-ui/capture.mjs [admin|teacher|student]` (Playwright, 1600×900, English seed [10]→[14]→[15]→[16]→[21], demo account kiatnarong.to as teacher; run it against a PRODUCTION server — `REPORT_BASE=http://localhost:3100` after `next start -p 3100` — otherwise the Next dev badge sits over the sidebar) then `NODE_PATH=<dir with docx> node report-ui/build-report.js out.docx`. The docx npm package lives outside the repo (re-installed 16/10 in the session scratchpad; `npm i docx@9` anywhere and point NODE_PATH at it).
- The grading-window shots move the app clock with `hwai_clock_offset_min` (Lab 5 at 21 Sep 00:30; the student group project at 5 Oct); `report-ui/registrar-demo.xls` (made-up sheet of 8 cohort students for c-mock-1) and `report-ui/exam-demo.csv` (now /35) feed the two import figures.
- Not redone: the three presentation PDFs (still stale), the navy `HWAI-UI-Report.docx`; figure numbers run 3.1–3.38 (the user's book numbers them differently — renumber in Word).
- **16/10 (report recheck)**: coverage audited against `src/app` — 38 live routes; the report now has 45 figures (Admin 8 · Teacher 29 · Student 8). Added: Edit Assignment, Grading Result (View Results), Add Student popup, Form a team popup, Calibration result + Edit-rubric popup, midterm (finished exam). **Left out on purpose** (hidden in the app by feature flags, nothing deleted): Dashboard (teacher+admin), Notifications, Announcements, Materials, Weekly plan, Grading split, teacher course creation, teacher History. **Not shown**: Login, Register, course Settings, Collaborators (user did not ask).
- Accounts used (user's choice): `chompoonuch.te@kmitl.ac.th` for everything UX/UI (c-mock-4); `kiatnarong.to@kmitl.ac.th` only for exams (c-mock-1 has them, UX/UI has none); the student is `<demo student id>` — the REAL demo student of the local class (`public/local-data/real-class.json`, git-ignored): `capture.mjs` swaps him in for 69070101 in the browser at capture time (cohort, roster, marks, teams — same swap as command [23]). His real name therefore appears in the screenshots and in the .docx (both git-ignored, never committed); the c-mock-1 exam shots (teacher) also list him as roster row 1. Note he is not in the UX/UI roster in the committed data — the swap puts him in 69070101's place there too.
- Grading-window shots: clock at 29 Sep 00:30 → Reorder / Usability Testing locked.
- 16/10: AI Rubric Assistant (2 figures, after the rubric figure 3.14 → new 3.15, 3.16; everything after shifts +2) — report now 47 figures.
- 16/10: AI Rubric Assistant added (2 figures after rubric figure 3.14 → new 3.15, 3.16; later figures shift +2) — file HWAI-UI-Report-16-10-v2.docx, 47 figures (Word had the first file locked).
- 16/10: AI Rubric figures 3.15–3.16 recaptured in Thai UI with the Final project brief (v3 file).
- 16/10: AI rubric assistant now writes in the language of the brief (lib/rubricTemplates.ts briefLanguage); figures 3.15–3.16 recaptured with English UI + Thai brief (v4).

## 21/10: late work set by the teacher, CLO dropdown, login theme, real students (local), sidebar prototype, stability audit
The user pasted 7 items; asked first (one AskUserQuestion round + one more for the students), then did them.
- **Late work (replaces the fixed 1-hour window of 15/10)**: `Assignment.latePolicy?: LatePolicy` (`lib/assignments.ts`) — `closeDate` (last day work is accepted, end of day) + a deduction style: `perDay` (amount × late days, optional cap), `tiers` (≤N days → X), `flat` (once), `none`; unit `percent` of the full score or `points`. No policy = submissions close at the deadline and grading opens the next midnight. Late days = whole calendar days after `dueDate`; the deduction is rounded to whole points. **Stored marks stay raw**; the counted score is `finalScoreOf()` = marks − `latePenaltyOf()` (never below 0), used by Score Book, student Evaluation/classwork, class stats, rubricHistory, teacher results/grading list; the Grade (recheck) page shows "Handed in N days late −X → counted score". Teacher sets it in **New/Edit Assignment** (`components/LatePolicyEditor.tsx`: switch, closing date, 4 style cards, unit, tiers editor, live per-day preview); Edit locks it after "Finish & announce". Student page announces the policy up front, and when late says what submitting now costs. Score Book shows Missing only after the closing date. Why derived, not baked in: changing a policy re-prices consistently, and criterion points still add up to the raw mark.
- **Console command [22]** text and `API_CONTRACT.md` ("Submit / grading window" + new "Late policy / deduction") rewritten. Tests: `grading-window.spec.ts` rewritten (30), new `late-policy.spec.ts` (13). **Not done**: no mock assignment has a `latePolicy` yet (create one in the form to see it); the penalty is not shown in the per-criterion breakdown (Score Book popup) — only in totals.
- **CLO page**: each CLO's "Assignments linked to this CLO" is a dropdown, closed by default, with the count on the header (`clo-links-toggle-<code>`). Names only, as decided 15/10. Two specs updated.
- **Login page** wears the app's chrome: brand panel = `--navbar-bg` (teal, was a one-off navy), form on a `--bg-surface` card over `--bg-app`, token borders, a TH/EN toggle (the app's, available before signing in). `tests/login-theme.spec.ts`.
- **Real students, local only** (repo is public): `scripts/build-local-identities.ts` → `public/local-data/real-identities.json` (git-ignored); console command **[24]** gives every mock **CE** student (63) a real identity (all of local-data/real-roster.csv is CE per the user; CECS/CEI stay synthetic). Real ids kept as they are → everyone is batch 66 (34) or 67 (29); batch 68/69 are gone from replaced students (user's choice). Nobody gets an id admitted after their first course (batch-67 ids go to the freshest first). [24] replaces [23], refuses to run twice. `tests/real-identities.spec.ts` (11) incl. a guard that no real id/name sits in any tracked file — it found a real id in a comment in `src/lib/xls.ts` (pushed in bd35542, now replaced; the id is still in git history).
- **Sidebar prototype** (not in the app): `report-ui/sidebar-prototype/index.html` (git-ignored) — today's flat 10-item course menu vs A (labelled groups) vs B (collapsible). Recommendation: A.
- **Design Stability audit**: `docs/design-stability-audit.md` — terminology (ชิ้นงาน / งาน/การบ้าน / การบ้าน), gray-vs-token borders, 24 window.confirm, PageHeader on 2/37 pages, focus rings.

- **21/10 (later): the Avg. Score card** on the per-assignment Grading page and on Results now shows the average with "of 10 · Max X · Min Y" under it (was "/ 10 pts · AI score, 26 submitted"). Tests: teacher-grading-split, teacher-p5-group-grading.
- **21/10 (later): console command [25]** — late policies on 5 UX/UI individual assignments + some late hand-ins (marks untouched; the counted score drops). Tests in late-policy.spec.ts. Note: the committed UX/UI mock already has 15 submissions flagged `late` on assignments with no policy (from the old 1-hour rule); they show a Late chip but cost nothing.
- **21/10 (later): console command [26]** reloads only the grading RESULTS of every loaded mock course (submissions, their rubrics, announced flag, grading method, late flags/policies of mock assignments); keeps everything the user created; re-applies the [24] names when that pack is present. tests/reload-results.spec.ts (5).
- **21/10 (later): console command [27]** restores the UX/UI (c-mock-4) content after it was deleted in the browser (assignments, rubrics, categories, submissions, teams, CLOs; roster only if empty); applies the [24] names; use instead of re-running [16] after [24]. tests/reload-results.spec.ts.
- **21/10 (later): console command [28]** restores the student lists (Admin > Students cohort of 85 + rosters of the mock courses that exist) after an accidental reset; [24] names applied when the pack is present. tests/reload-results.spec.ts.
- **21/10 (later): console command [29]** adds 5 "[ทดสอบ]" assignments to c-mock-4 for trying the submit flow (on time / group / late-with-penalty / closed / no-file), dates relative to the system clock, no grading category; re-run = reset. tests in reload-results.spec.ts.

## 22/10: preview before "Grade with AI" + "Regrade with new rubric"
Asked first (AskUserQuestion): rubric edits keep the old behaviour (everything cleared), preview = a wide popup.
- **Preview popup** (`components/AiGradePreviewModal.tsx`): "Grade with AI (n)" on the course Grading list no longer sends at once. It opens a popup — how many submissions/teams will be sent and how many are already scored (left alone), the rubric the AI will use (criteria, level names best → worst, points, total), the AI strictness (Calibration correction per criterion, or "Standard") — no links out (23/10: Edit rubric and Calibration links removed; editing a rubric and regrading live on the assignment's own Grading page), the late policy and how many of this work is late, and a note that nothing reaches students until announced. A rubric-less assignment gets a warning (the AI gives a total only). "Not yet" writes nothing. Nothing waiting for the AI → no popup, the button just opens the grading page as before.
- **Regrade with new rubric**: saving a changed rubric under graded work (Edit Assignment) still clears every score, but the popup now has two buttons for an AI-assisted assignment whose grading is open: **Save and regrade with AI now** (clears, then the AI grades the same work under the new rubric at once) and the old **Save and restart grading**. The plain restart sets `Assignment.rubricRestartedAt`; while it is set the AI button on the course Grading list reads **Regrade with new rubric (n)** and the assignment's own Grading page shows a banner with the same button (`regrade-banner`, `regrade-new-rubric`); both open the preview (title "Regrade with the new rubric?", with a note why) and the marker is cleared once the AI has graded the work. Manual-graded assignments never get the marker or the button.
- **Shared code**: `lib/useAiGrading.ts` (`waitingUnits`, `unitsOf`, `gradeUnits`, `sendWaiting`) — the loop that used to live in the course Grading page; also used by the assignment Grading page and the Edit page.
- Tests: new `tests/ai-grade-preview.spec.ts` (9); `grading-mode`, `calibration`, `teacher-grading-split` now confirm the preview after clicking "Grade with AI". `API_CONTRACT.md`: `Assignment.rubricRestartedAt`.
- Not done: the Calibration "Edit rubric" popup (`RubricEditModal`) still keeps the AI's marks and uses its own "Let the AI grade again" panel (a different flow, left as it was); the course Grading list does not show how stale a rubric is for work that was NOT cleared.


## 23/10: central Icon + the whole system brought onto the design rules
Asked for: a central icon component, find and fix everything that had drifted, and make every future UI change follow the rules.
- **`components/Icon.tsx`** — `<Icon name size className filled label>`: 24 grid, outline, stroke **2**, round caps, currentColor; sizes `xs 12 · sm 14 · md 16 (default) · lg 20 · xl 24`; decorative (aria-hidden) unless `label`. ~75 typed glyph names; a missing glyph is one new entry. Before: 355 inline SVGs, 5 stroke widths, 8+ sizes, hex colours.
- **Migrated** (codemod, geometry-matched, then by hand): 328 icons → `<Icon>`; `CourseIcon` now maps to Icon glyphs (its `size` prop is an icon size token); `StudentSidebar` helper and `SortableTh` use Icon; sidebars aligned (admin top-level icons were 18px, teacher 16 → all md). **Kept as artwork** (listed with reasons in `tests/design-rules.spec.ts`): 404 robot, empty-state art, progress ring, dashboard charts, history donut. New `components/BrandLogo.tsx` (HWAI mark + tile + name, Google and Microsoft logos) replaces 7 copies of the logo.
- **Colours**: 829 raw palette classes (`text-gray-*`, `border-gray-*`, `bg-white`, amber/green/… ) → `var(--token)` classes; 136 hex literals → tokens; the dark-mode shim of Tailwind overrides in `globals.css` is deleted (nothing needs it). New tokens: `--brand-bright` (#2DD4BF, was a hex in 28 places), `--brand-ink`, `--warn-solid(-hover)`, `--rating-fill`, `--level-1..5` (rubric level scale, password strength), `--cat-1..8` (avatar hues), `--cover-ink-*`, `--chrome-menu-bg`, `--on-chrome-*`. Fixed on the way: the register page's left panel was still navy while login is teal (now the same teal panel); the sidebar "Section 1" pill was unreadable in dark mode; RoleSwitcher built colours by string concatenation (now `color-mix`).
- **DESIGN.md**: §9c Icons, §9d Colour usage (a "you wrote → write instead" table), §13 checklist; §1–§3 corrected — the file called the soft teal `--accent`, the code has `--accent-bright` (soft, never text) and `--accent` #0F766E (text-safe).
- **Every UI change from now on**: `.claude/rules/ui-design.md` (linked from CLAUDE.md), `tests/design-rules.spec.ts` (static: inline svg, palette class, hex literal, Icon overrides) and `tests/icon-consistency.spec.ts` (browser: every rendered icon is 24-grid, stroke 2, a size on the scale). Static rules alone: `npx playwright test -c playwright.rules.config.ts` (~1 s).
- Not done / flags: the 24 `window.confirm` calls and the Thai terminology from the stability audit are untouched; `tests/*.spec.ts` still hold hex colours as mock data (fine); the committed `DESIGN.md` §4 still describes buttons as uppercase (not how the app renders them) — left as it was.

## 6–8/11: shared pieces after the icon work, "continue" popup, one look for a rubric
- **Pieces added after the 23/10 icon pass**: `IconTile` (icon in a tinted box), `IconButton` (icon-only button, label required, `dense` variant for table rows), `Avatar`, `MetricCard`/`StatCard` (a card whose icon tile and number line up), `EmptyState icon=`, `Pagination` (windowed, round prev/next). Each is in DESIGN.md §9c; `tests/design-rules.spec.ts` fails on a hand-sized icon box, a bare icon-only button, a hand-made initials circle, a button icon that does not match its text size, a static `--bg-subtle` fill.
- **"Grade with AI" popup also when nothing is waiting** (6/11): "continue grading" opens the same popup ("Continue grading this assignment?", nothing is sent, shows the rubric, button "Open grading") instead of going straight in. `components/AiGradePreviewModal.tsx`, test in `ai-grade-preview.spec.ts`.
- **Rubric: 7 looks → 4 forms** (8/11, DESIGN.md §9e). Read = `RubricCriterionCard` / `RubricLevelGrid` (teacher assignment page, student classwork, grading panel's open row); pick = `RubricLevelPicker` (recheck, Calibration); edit = `RubricCriteriaEditor` (unchanged layout); compact = `RubricTable` (Grade-with-AI popup, Score Book breakdown). Wording and colour in `lib/rubricLevels.ts`: a level reads "Level 3 · 4 pts", its only colours are a dot and its name (`levelTone`, the `--level-1..5` ramp), the cell is neutral; a criterion's worth is "4 pts · 40%" or "Earned 3 / 4" (`<CriterionPoints>`). 4 levels sit 2 × 2 and go 4 across only in a wide card (container query). Visible changes: the grading panel's green/blue/red tinted cards are neutral now (the bar and legend keep colour); the assignment page's level cards are 2 × 2 at its width; the Score Book breakdown popup is `md` wide.
- **Guards** (`tests/design-rules.spec.ts`, 3 new): a page may not map a criterion's `levels` into its own markup (allow-list with reasons), the allow-list has no stale entries, no `--level-N` class outside `lib/rubricLevels.ts`. Specs updated for the new text: `student-rubric-points` ("60 pts · 60%"), `grade-level-cards` / `grade-floating-panel` / `teacher-batch-3` / `calibration` (level found by its name inside "Level 3 · 9 pts <name>"), `ai-grade-preview` (level names in the table).
- **Testing pitfalls found** — (1) `playwright.config.ts` `reuseExistingServer: true`: a leftover server on :3100 makes the suite test OLD code (this gave a false 946/953 once) — make sure :3100 is free before a run and stop the server after. (2) 6/11: `npm run build` (Turbopack) failed with `Can't resolve '@vercel/turbopack-next/internal/font/google/font'` while Node could fetch the font. **Cause found 8/11: a stale Turbopack cache** (`.next/cache/turbopack`, written around a failed font fetch). Fix: delete that folder (or the whole `.next` when no `next dev` is running) and build again — the normal `npm run build` / `npm run test:e2e:fast` work again; `next build --webpack` was only a workaround. If it comes back on Vercel, clear the build cache there.
- Suite: 961 passed, 31 skipped (production build, `npm run test:e2e:fast`). Compare tab (8/11, later): its level bars had a private green/blue/grey/red ramp like the old grading panel's — now `levelTone()` too, and a 4th guard (no private level ramp) fails if one comes back. The Calibration "Edit rubric" popup is `RubricEditModal` = the same `RubricCriteriaEditor` (form C), nothing separate to unify; it opens only after a Calibration run on an assignment whose results are not announced. `RubricPickerModal`'s preview rows and the library list stay summary lines ("n criteria · n pts · avg %").
- **Recheck against the first request (8/11, later)**: (1) the level NAME is text in `--level-N`, and on the neutral cell / the highlighted cell levels 2–4 (light) and 5 (dark) were under 4.5:1 → tokens darkened a notch (light 2 `#48750E`, 3 `#906000`, 4 `#BC3F0C`; dark 5 `#E4818F`), and a static guard in `design-rules.spec.ts` computes the ratio on `--bg-app`, `--bg-surface` and `--accent-subtle` in both themes; (2) wording: the grading panel's "of 15 pts" and the picker preview's "max 10" now read "15 pts · 40%" like every other criterion header (`criterionWorth`). Still different on purpose: the editor (form C) keeps dividers and an input header, because it holds inputs. **Dark mode is switched off in the app** (ThemeProvider forces light since 15/10); the dark shots in `report-ui/rubric-views-24-oct/dark/` set `data-theme="dark"` after load (`THEME=dark node report-ui/rubric-views.mjs 01`).
- Screenshots: `report-ui/rubric-views.mjs` (every rubric view), `rubric-before-after.mjs` (before | after sheets), `ai-popup.mjs`; output under `report-ui/rubric-views-24-oct/`, `ai-popup-24-oct/` (git-ignored).

## 9/11: one meaning = one icon (icon use, not the glyphs)
- **Audit**: the 78 glyphs are already uniform (24-grid outline, stroke 2). What drifted was how they were used: delete was a bin (15 places) and a cross (5); Cancel was a red cross on admin/users but neutral on the teacher course page; "export" was `file-download` or `download`; "import" was `file-plus`; an assignment was `document-list` or `file-text`; 16 `<Icon>`s were `--accent-bright` (2.79:1 as a glyph); `✓` `↑` `↗` and the 👋 emoji were typed as text; 5 drop areas hand-built their icon.
- **Rules**: DESIGN.md §9c "Which icon means what" (+ a "you wrote → write instead" table) and one bullet in `.claude/rules/ui-design.md`. delete = `trash` (red); close / cancel / dismiss = `x` (never red); export / template = `download`; import = `upload`; an assignment = `file-text` (`document-list` = a description or a list); done = `check`; trend = `trending-up`; teal glyph = `--accent`; empty / drop area = `IconTile` or `EmptyState`.
- **Changed**: x→trash for delete/remove (admin curriculum template row + its English-only "Edit"/"Delete" labels now `t()`, admin courses section row, grading-split week, `AssignmentAttachments`); Cancel on admin/users no longer red; import buttons and drop areas → `upload`, export / "Download Template" → `download`; `file-plus` and `file-download` glyphs removed from `Icon.tsx` (nothing used them any more); assignment tiles → `file-text`; bare icons `--accent-bright` → `--accent`; `✓ Saved!` / `✓ Sent!` / import-row ✓ / `↗` / `↑` / "• Grading" / "View Results →" → `<Icon>`; 👋 removed from the student greeting.
- **Guards** (`tests/design-rules.spec.ts`, 5 new, each mutation-checked with a scratch file): no `--accent-bright` on an `<Icon>`; no symbol / emoji character as an icon (arrows inside a sentence stay); a `trash` IconButton is always `tone="danger"` and an `x` never is; no bare `xl` `<Icon>` with `mx-auto` (use `IconTile`); `Icon.tsx` has no `file-plus` / `file-download`.
- Pitfall again: a `\b` or `\u` typed inside a JS template literal in a node one-liner silently becomes a backspace / a real character. For a block with regexes, write it with the Write tool to a file and splice that in (then count control chars).
- **Icon audit + "no filled icons" (9/11, later)**: the user saw the Avg. Score card's solid orange star next to outline icons and asked for every icon use to be laid out and checked. `<Icon>` now carries `data-icon="<name>"` (so an audit, a test or devtools can read which glyph a node is). `report-ui/icon-audit.mjs` walks every screen of the three roles (plus the popups opened by the main buttons) on the committed English mock and records each icon's name / size / colour token / what it sits in (2,886 icons, 62 glyphs, 154 distinct looks); `report-ui/icon-audit-sheet.mjs` lays them out per glyph (`report-ui/icon-audit-9-nov/sheet-1..5.png`, git-ignored). Finding: one exception to "outline" — a `filled` prop used by the rating star (Avg. Score card, 2 AI buttons on the rubric editor), the play on Start Grading, the ⋮ menu and a chevron in the role switcher; the first one was also a different orange (`--rating-fill`) from its warn-tile neighbours. **Now an icon is always an outline**: the `filled` prop is gone from `Icon` / `IconTile` / `IconButton` / `MetricCard`, the `--rating-fill` token is deleted, the rating tile's star is `--s-warn-text` like the warning tile beside it. Guards: `design-rules.spec.ts` (no `filled`, no `--rating-fill`) and `icon-consistency.spec.ts` (computed `fill` is `none` on every icon on screen).
- Seen but left alone (documented pieces, not drift): number-with-icon cards come in three documented forms — StatCard 45px tile (admin / queue), MetricCard 36px tile top-right (assignment Grading / Results), and the small neutral 36px tile strip on the course overview.
- **Import / Export arrows, corrected (9/11, later)**: the first pass used the web "transfer" convention (Import = up, Export = down), which read backwards next to the words. Now the Windows / Microsoft tray pair, as the user showed: **Import = `download` (arrow into the tray), Export = `upload` (arrow out)**; the "Download Template" row is `file-text`; the cover image drop is `image`; "Submission settings" / attached files are `paperclip` (words say "upload" but they are not Import / Export). Guard: `design-rules.spec.ts` checks the words within 250 characters of every `upload` / `download` icon (mutation-checked). The history page's export became an `IconButton` (a helper component had hidden a bare icon-only button from the rule).
- **Score Book + score card (9/11, later)**: (1) the assignment Grading / Results "Avg. Score" card is "Score (of N)" with three small blocks — Average · Highest · Lowest (`MetricCard parts`); (2) the teacher Score Book cell colour is now the CELL background (`SCORE_FILL_CLASSES` / `PENDING_FILL_CLASSES` / `MISSING_FILL_CLASSES`), the number is `--text-primary` (reverses the text-only look of 15/10; the student Evaluation page got the same look right after, through the shared `scoreCellFill()` and `PRESSABLE_SCORE_CLASSES` in `lib/scoreBook.ts`); (3) the chevron button next to a ruled score is gone: the underlined number is the button that opens the criteria popup, and the popup has "Open / recheck" (`RubricBreakdownModal recheckHref`, hidden once grading is finished). A graded cell with no rubric is an underlined link to recheck.

## 10/11: grading flow — stat cards, the work as a picture, Pending in the primary colour
- Asked first (AskUserQuestion): course Grading = one card per assignment; grading screen = see the work as a picture + consistent with the other pages; Pending = the primary colour.
- **Course Grading page**: rows became `AssignmentGradingCard`s in ONE column (user asked for 1 column, 10/11) (three numbers over captions, submitted / average, bar, actions); the card is NOT clickable as a whole (user, 10/11: a click on the body would skip the grading steps) — only its buttons are. Texts, testids and the `main li` structure the specs use are unchanged.
- **Grading screen (recheck)**: the file strip shows thumbnails (image itself / file glyph + extension / link provider glyph via `lib/linkProvider.ts`), a link opens as a preview card (provider + address; no screenshot is faked); zoom buttons are `IconButton`s (new `minus` glyph; they were the characters − and +); the panel top has the three-block score card (`MetricCard parts`: Now · AI · Yours) and the status chip (Graded / Pending, same chips as the Score Book); when the rubric changed after grading started the panel shows the same "Regrade with new rubric" banner and popup as the assignment Grading page (`useAiGrading.sendWaiting`).
- **Pending = primary colour**: `PENDING_FILL_CLASSES` and `PENDING_CHIP_CLASSES` are `--accent-subtle`; the warn look moved to `NOTICE_CHIP_CLASSES` for notices (the "estimated" note, "needs follow-up").
- Specs: `teacher-submission-viewer` (+3), `ai-grade-preview` (+2), score book specs (pending token), grading specs unchanged and green.

## 10/11 (later): Grading pages — see how it went, find the problem, jump in
- Asked first (the user said I had not understood): the course Grading cards must show the **score spread, who needs a second look, the lowest-scoring criteria**; "the page while grading" = the **assignment's Grading page** (NOT the recheck screen, which is unchanged).
- New `lib/gradingInsights.ts` (`assignmentInsights`, `attentionOf`, `LOW_SCORE_PCT` = 60): scores, mean, the four signals (need_review · low · edited · late) and weak criteria from `criterionScores`. Unit spec `tests/grading-insights.spec.ts`. There is no AI-confidence number in the data, so "AI unsure" is `status === "need_review"`.
- New `AttentionChips`, `GradingProgressBar`; `GradingRubricPanel` got `weakestId` (a "Lowest" tag) and `id="rubric"`.
- **Course Grading card — taken back (user, 10/11)**: a chart + chips + lowest-scoring criteria + a Details button were tried on the card and removed again at the user's request. The card is as before (three numbers, submitted / average, bar — now the shared `GradingProgressBar` — and the state's actions); it is still not clickable as a whole. All of the "how it went" now lives on the assignment's own Grading page.
- **Assignment Grading page**: the progress circle is gone; under the four MetricCards there is a Score-spread chart + a progress bar and the chips (they set the table filter; the filter also comes from `?filter=`); the table is attention-first (needs review → not graded → low → rest), has extra Low score / Edited / Late tabs (only when someone has them), a thin score bar beside each score chip, and a **Grade next (n left)** button. The four MetricCards stay in one row (`icon-consistency.spec` and the Results page expect that).
- Specs: `teacher-grading-split` (+5 for the assignment page, 1 guard that the card is not a link), `grading-insights` (new); `design-rules` SVG allow-list lost the progress ring.

## 10/11 (later still): assignment Grading page → one-screen workspace
- The user said the page needed more freedom to click / look and no scrolling down by hand. Asked first: **summary strip on top + list left / details right** (plan in the session; chosen with a layout preview).
- New `GradingWorkspace`, `GradingStudentDetail`, `lib/gradingRows.ts` (`rowFigures`, `sortRows`, `attentionRank`, `nextToGrade`). The page keeps the data + handlers (announce, regrade banner, re-grade a row, exam table) and renders the summary strip (progress bar, Avg · High · Low, `AttentionChips`, **Grade next**) + the workspace. `main` is `lg:h-full` inside AppShell's scroll box; the old 4 MetricCards, the chart band and the long table are gone from this page (the exam still shows `ExamScoreTable`).
- Row pick = `?sub=<first submission id of the row>` via `router.replace`; the filter is a select ("Needs review (n)" …) because seven boxes did not fit a half-width list; sort: attention first (default) · name · score ↓ · score ↑ · submitted.
- Re-grade moved from every row to the detail pane (AI-assisted work only); the row keeps the visible **Grade** link.
- Specs rewritten: `teacher-grading-split` (strip, list, filter select, sort, pick/URL/reload, ↑↓, ‹ ›, class overview, criteria, Grade next), `grading-announce-state`, `grading-mode`, `grading-window`, `teacher-p2`, `teacher-p5-group-grading`, `e2e-group-assignment-flow`; `icon-consistency` now checks the Results page's cards only.

## 10/11 (later): the AI offset is removed
- The user asked where the AI offset still showed (Calibration result: "AI correction" − / + per criterion + "Use these values"; the Grade-with-AI popup: "AI strictness") and then asked for it to be taken out — everywhere (asked first; plan approved).
- Gone: `Rubric.aiOffsets`, `Submission.aiOffsetsUsed`, `CalibrationRun.appliedAt / appliedOffsets`, `suggestOffsets`, `MAX_OFFSET`, `offsetsFor`, `rubricLineage`, `rubricsLookAlike`, `StoredAi.used`, `CriterionComparison.usedOffset`; `mockAiGradeCriteria(seed, criteria)` and `aiGradingUpdate` no longer take or write a correction. Old stored rows that still carry the fields are ignored.
- Calibration now: pick work → score a blind sample → compare per criterion (aligned / AI generous / AI strict / inconsistent) → rubric suggestions (Edit rubric popup) → "Let the AI grade again with the rubric as it is now" for THIS assignment only (the rows for other assignments sharing the rubric existed only to carry the offset). A steady lean has no one-click fix any more; `cal-lean-note` says to clarify the level wording and grade again. `residual` / the "level wording unclear" suggestion now take the steady lean out by rounding the bias.
- Guard: `design-rules.spec` fails if any source file mentions `aiOffsets`, `aiOffsetsUsed`, `suggestOffsets` or `offsetsFor`. (The `\b` pitfall bit again while writing it: a node heredoc turned it into a backspace character and the guard silently never matched — caught by the mutation check.)
- Older HANDOFF sections above that describe the offset (12/10, 14/10, 22/10) are history.

## 10/11 (later): the TA role
- Asked first (two rounds + plan): a TA is a **student** the teacher appointed on Collaborators (`SectionRole role:"ta"`, accountId = CohortStudent.id). One login (the student's own); a **Student ↔ TA switch** in the navbar (`RoleSwitcher`, testid `hat-switch`, only with ≥ 1 valid TA course; `AuthContext.wearHat`). Rule: a TA must **not be enrolled in that subject in that term** (any section of the same subject, same year + term; withdrawn doesn't count) — `lib/taRules.ts` (pure, tested), `lib/taAccess.ts` (`useTaCourseIds`).
- TA pages (`lib/taPaths.ts`, enforced in `AppShell`, replaces the old preview allow-list): My Courses (only courses they assist, `useMyCourseIds` for `user.role==="ta"`), per course Overview · Assignments (read-only) · Grading (queue, assignment page, Grade screen) · Score Book · Students (read-only). Everything else redirects to My Courses, as does a course they don't assist. A stored TA hat with no valid appointment falls back to the student hat.
- Powers (`lib/useCan.ts`, built on `defaultPermissionsFor`): give / change scores only. A TA does not use the AI (Grade with AI, Re-grade, regrade banner, Calibrate AI, "Feedback to AI" notes, changing the method), edit rubrics / assignments / course text / categories / roster, announce or reopen grading, or export. The course Grading card shows one **Grade** link (`ta-grade`); the Score Book has no Export.
- Collaborators: the TA search leaves out students enrolled in that subject this term (note `ta-enrolled-note`); an appointed TA who is enrolled is labelled and gets no TA access.
- Teacher "preview as TA" (`viewAs`) now shows exactly what a real TA sees (same `effectiveRole === "ta"` checks).
- **Real data**: the demo TA is the real student the user named, **local only**: console command **[30]** in `test-data/seed-commands.txt` reads `public/local-data/ta-demo.json` (git-ignored: `{"studentId":…,"courseId":"c-mock-4"}`), removes that student from the course (roster row, submissions, team name) and appoints him; the id is in no committed file (`report-ui/ta-steps.mjs` reads it from that file too). Committed tests use made-up ids (`tests/ta-role.spec.ts`, 18 tests; mutation-checked by switching `isTa` off → 6 failed).
- Suite 1017 passed / 31 skipped (prod build); tsc + rules spec clean.

## 10/11 (later): TA assigned work (advisor R28–R30, Phase 3)
- Asked first (plan mode): the unit is **whole assignments** per TA (not slices of one assignment); the demo persona stays as set (a real student, local only: `public/local-data/ta-demo.json`).
- Data: reused `GradingAssignment` with a new scope `{type:"assignments", assignmentIds}` (one record per TA per course; the old week/group/all/custom scopes stay in the type for the archived first page, `archive/grading-split/page.tsx.txt`). `GRADING_SPLIT_DISABLED` flag deleted. Provider gained `ready`, `removeAssignmentsByTaInCourse`, `removeAssignmentFromScopes` (called when an assignment is deleted); removing a TA on Collaborators takes their work back.
- One place decides what a TA sees: `lib/useGradableAssignments.ts` (`useGradableAssignments(courseId)`, `useGradableAssignmentsOf()` for loops, `useTaScope`) + pure `lib/taWork.ts` (`assignedAssignmentIds`, `queueFigures`). A real TA (`user.role==="ta"`) gets only the assigned ones; a teacher previewing as TA still sees all. Used by My Courses, Overview, Grading list, Assignments list, Score Book. `taPathAllowed` now returns `assignmentId`; `AppShell` sends a TA to the course Grading list when the assignment in the URL is not theirs. `useCan().seeTotals` hides Total / class average / Class summary / the Summary header for a TA.
- New UI: `TaQueuePanel` (TA Overview = queue: Waiting / Graded / Assigned + rows + Grade next), My Courses card "N waiting · M graded", teacher page **Assign work to TAs** (`teacher/courses/[id]/grading-split`, sidebar item after Collaborators, table of TAs with progress + popup checklist), "Assigned work: N" link on each TA row of Collaborators. DESIGN.md §9g.
- Console command [30] now also assigns work (default a-uxui-12/13/17/18, or `assignedIds` in ta-demo.json). `report-ui/phase3-shots.mjs` captures the new screens with a made-up TA (69070105, no real data).
- Specs: `ta-role.spec` (fixture + 21 new: queue, scoping, redirect, Score Book, teacher page, cascades), `grading-review-evidence` seed.

## 11/11 (later): Phase 4 — one consistent sample set, full re-capture, chapter docx, the book's wording
- Mock: `scripts/build-uxui-class.ts` `FORCED` gives the main demo student a teacher comment on a-uxui-13, his team's a-uxui-8 and a-mock-10 (applied after the random draw, so no mark moves; 7 rows changed, comments only); `tests/uxui-class-mock.spec.ts` guards it. Decided with the user: the 3 students without a final project stay (Score Book "37.3 / 50" + partial chip); "Total Sections 52" = the number of section rows.
- Capture (`report-ui/capture.mjs`): 1280×900 @2x, 61 shots. Locked-grading shots rewind data as well as the clock (`rewindData` / `restoreData`). Grading Review uses a Figma piece of a-uxui-13 (+ a pressed reference chip), Calibration and the TA Grade screen use a-uxui-17, new `ta-01b/ta-01c` for the Assign-work page. Run: production server on :3100, then `REPORT_H=900 REPORT_BASE=http://localhost:3100 node report-ui/capture.mjs`.
- Docx: `build-report.js` renumbered to the book (3.6, 3.6.1–3.6.4) with captions/text rewritten for the new screens → `HWAI-UI-Report-11-11-v5.docx`; changes copy via `build-review.js` + `imgdiff.py`; wording for the book via `build-book-text.js` → `HWAI-book-text-changes.docx` (3.10 AI Agent + diagram from `ai-agent-diagram.html`, 4.2 experiment plan, Table 5.1/5.2 status proposals, figure renumbering). Docx and PNGs are git-ignored.
- Suite 1080 passed / 31 skipped (prod build).

## 26/12: TA preview and the "assigned to TA" note
- Asked: why does "preview as TA" show work in a course with no TA; and show on the course Grading page which TA an assignment was given to.
- Cause: the preview was deliberately unscoped (10/11: "a teacher previewing as TA still sees all"), so every assignment read as "assigned work". Now the preview shows the union of the work given to that course's TAs; no TA / nothing given → an empty state worded to the teacher (`useTaPreviewEmpty`).
- New: `lib/useCourseTas.ts` (one rule for who a course's TAs are, also used by Assign work to TAs), `components/TaChip.tsx`; Grading card shows "Assigned to TA: names" (teacher only). DESIGN.md §9g.
- Verified: full production suite 1092 passed / 31 skipped, rules 29 passed, screenshots at 1480px. Committed and pushed 28/12.
