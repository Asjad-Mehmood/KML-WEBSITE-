# Admin redesign: every page its own address, everything clickable

*Plan, 29 Nov 2026. Status: phases 0 to 3 done (see section 8).*
*Read this before working on `app/admin` or `components/admin`, and tick the progress list as phases land.*

## 1. Where it is today

| What | Today |
|---|---|
| Address | One page, `/admin`. The open tab is in the hash (`/admin#mail`); its sub-part (an app under Releases, a Settings section) is only in memory, so a reload or a shared link loses it. |
| Code | `app/admin/AdminClient.tsx` (~1,000 lines) holds the menu, the login check, 20+ pieces of state and the data of several tabs; 40 files in `components/admin` (~13,500 lines). The largest: `SurveyorDetailModal` 1,137, `AdminReleases` 934, `AdminFiles` 915, `AppTab` 802, `ReleaseTools` 787. |
| Loading | On opening, the page loads the stats, every user, the activities, the downloads and **up to 1,000 conversions**, whatever tab is open. "Refresh" loads all of it again. |
| Detail | A person opens in a modal (`SurveyorDetailModal`); its address doesn't change, so it can't be linked, bookmarked or opened in a new tab. Releases, broadcasts, PCs, messages and emails have no page of their own. |
| Clicking | Names, emails, versions, PCs and numbers are mostly plain text. To get from a download to its person, or from a person to their PC, you search again. |
| Data | Every tab fetches in the browser with `adminFetch` (a token from localStorage plus the cookie). Filters and page numbers live in state and are lost on reload. |

What works and stays: the admin address (`admin.surveyxdigital.com`, `middleware.ts`), the admin session check (`getAdminSession`), the API routes under `app/api/admin`, the light / dark admin theme, the Ctrl+K search, and the admin log.

## 2. Goals

1. **Every screen has its own address.** Tabs, sub-tabs, a person, a release, a PC, an email: each has a URL. Reload, Back, a bookmark, "open in new tab" and a link sent to a colleague all open exactly that screen.
2. **Everything is clickable.** A person, email address, app, version, PC, file, release, broadcast, message or number links to its own page or to the list filtered by it.
3. **Fast.** Each page loads only its own data, on the server, and shows it as it arrives (skeletons, streaming). Nothing loads "everything" at start.
4. **More detail, less hunting.** Detail pages show the whole story of a thing (a person: account, plan, apps, PCs, downloads, files, emails received, messages, reviews, admin changes), each part linked.
5. **Easier controls.** One way to filter, sort, search, page, select and export every list. Actions sit where the thing is, with a confirmation and an undo where possible, and every one is in the admin log.
6. **Rebuilt clean.** Small files, shared components, server-first, tested. `AdminClient.tsx` and the modal-based tabs are retired at the end.

## 3. The new addresses

All under `/admin` on the admin address. `[id]` is the thing's id. Filters, search, sort and page are query parameters (`?q=…&app=…&sort=-created&page=2`), so they are kept in the address too.

```
/admin                                   Dashboard
/admin/attention                         Needs attention (everything that waits on an admin)

PEOPLE
/admin/people                            Every account   ?q= &app= &plan= &confirmed= &country= &sort= &page=
/admin/people/[id]                       A person: summary
/admin/people/[id]/activity              …what they did, per app
/admin/people/[id]/downloads             …what they downloaded
/admin/people/[id]/files                 …their saved files and jobs
/admin/people/[id]/devices               …their PCs, sign-ins and trusted browsers
/admin/people/[id]/emails                …every email sent to them, and how it went
/admin/people/[id]/billing               …plan, Pro given, payments, points
/admin/people/[id]/history               …admin changes to this account
/admin/teams, /admin/teams/[id]          Teams and their members
/admin/invites                           Invite-a-friend referrals

USE
/admin/usage                             Monthly active people, goal, top users
/admin/activity                          Activity of every app      ?app= &person= &type= &from= &to=
/admin/downloads                         Every download             ?app= &version= &country=
/admin/downloads/[id]                    One download (who, where, which file)

DATA
/admin/files                             Saved files and jobs       ?app= &person=
/admin/files/[id]                        One file, with the viewer
/admin/points                            Converted points

APPS
/admin/apps                              Every program at a glance (newest version, active PCs, trend)
/admin/apps/[app]                        One program: overview
/admin/apps/[app]/people                 …who uses it
/admin/apps/[app]/pcs                    …the PCs with it and their versions
/admin/apps/[app]/versions               …versions in use
/admin/apps/[app]/settings               …its settings and features (today's AppTab)
/admin/pcs/[id]                          One PC: its programs, versions, person, last seen
/admin/toolkit                           Survey Toolkit: overview
/admin/toolkit/{accounts,pcs,activity,downloads,access}

ENGAGE
/admin/releases                          Every release              ?app=
/admin/releases/[id]                     One release: notes, links, email it, who updated
/admin/broadcasts/[id]                   One release / review email going out: progress, recipients
/admin/reviews                           Reviews                    ?app= &status=
/admin/reviews/[id]                      One review: approve, reply, hide
/admin/messages                          Contact messages           ?status=
/admin/messages/[id]                     One message: reply, mark done, open the person
/admin/email                             Write an email
/admin/email/sent                        Sent emails
/admin/email/sent/[id]                   One sent email: progress, every recipient, failures
/admin/email/accounts                    Sending accounts and today's counts

MONEY
/admin/payments                          Plans, prices, Paddle, Pro given
/admin/payments/[id]                     One payment

SYSTEM
/admin/settings                          Settings: index of the sections
/admin/settings/[section]                status, access, notices, home, toolkit, downloads, features, traverse, release, security, system, history
/admin/system                            Health: database, email accounts, cron, storage, app source, backups
/admin/log                               Admin log                  ?who= &action= &target=
/admin/log/[id]                          One change: before / after, and the thing it changed
```

**Old links keep working.** `/admin#mail`, `/admin#releases` and the rest are sent to their new address (a small script on `/admin` reads the hash and replaces the address). Emails and the apps that link to `/admin#…` need no change.

## 4. How it is built

### 4.1 Structure (Next.js 16 App Router)

```
app/admin/
  layout.tsx            server: admin check once (moved from page.tsx), the shell
  page.tsx              Dashboard
  loading.tsx           skeleton for any page without its own
  error.tsx             "This page couldn't load" + retry, for any page without its own
  not-found.tsx         "No such person / release …"
  people/
    page.tsx            list
    [id]/
      layout.tsx        the person's header and sub-tabs (loads the person once)
      page.tsx          summary
      activity/page.tsx …
  @modal/(.)people/[id]/page.tsx   quick view (see 4.4)
  …one folder per address in section 3
components/admin/ui/    the shared parts (4.3)
lib/admin/queries/      one file per area: the reads the pages call on the server
lib/admin/actions/      one file per area: the changes (Server Actions), each logged
```

- **Before writing code**, read the guides in `node_modules/next/dist/docs/01-app` (AGENTS.md). In this version `params` and `searchParams` are Promises (`const { id } = await params`), and Middleware is called Proxy.
- **Server first.** A page is a server component that reads its data straight from `lib/admin/queries` (Prisma). Only the interactive parts are client components: filters, a form, a chart, a menu. No more loading lists through `/api/admin/*` from the browser for reading.
- **Changes** go through Server Actions in `lib/admin/actions`. Each one checks the admin session itself, writes the admin log, then calls `revalidatePath` for the pages it touches. The existing API routes stay for the apps and for anything the browser must poll (broadcast progress).
- **Sign-in:** the layout checks the session cookie on the server. The localStorage bearer token (`adminFetch`) is no longer needed on the new pages.
- **Streaming:** slow parts of a page (charts, counts across big tables) sit in `<Suspense>` with a skeleton, so the page shows at once.
- **Caching:** dashboard counts and per-app summaries are cached for 60 s (`use cache` with a tag, or `unstable_cache`, whichever this version recommends). An admin action clears the tag. "Refresh" in the header is `router.refresh()`: it reloads only the open page.

### 4.2 The shell

- **Sidebar:** the same groups as today (Overview, People, Use, Data, Apps, Engage, Money, System), with real links (`<Link>`) and the active one taken from the address. Badges (new messages, reviews waiting, emails going out, failed broadcasts, email accounts full) come from one light query in the layout, cached for 30 s.
- **Top bar:** breadcrumbs (`People › Ali Khan › Downloads`), the Ctrl+K search, Refresh, light / dark, and the admin's menu.
- **Phone:** the sidebar becomes a drawer, with a bottom bar for Dashboard, People, Attention, Messages and Search. Tables turn into cards.
- **Keyboard:** Ctrl+K search, `g p` people, `g a` apps, `g r` releases, `g m` messages, `/` focuses the page's filter, `j` / `k` move through a list, Enter opens.

### 4.3 Shared parts (`components/admin/ui`)

| Part | What it does |
|---|---|
| `PageHeader` | Title, breadcrumbs, a short line, and the page's actions on the right |
| `RouteTabs` | Sub-tabs that are links (`/people/[id]/files`), with counts |
| `DataTable` | Server-paged list: sortable columns, filters in the address, search, select rows + bulk actions, column chooser, sticky header, export to CSV / Excel of the filtered list, whole row is a link, empty and loading states, cards on a phone |
| `FilterBar` | Search, chips (app, plan, country, date range), "clear all"; writes to the address |
| `StatCard` | A number, its change against last period and a sparkline; the whole card links to the list behind the number |
| `EntityLink` | One component for every link to a thing: `<EntityLink person={id}>`, `app`, `release`, `pc`, `file`, `message`, `broadcast`, `email`. It shows the name and a small icon, opens the quick view on click and the full page on Ctrl / middle click, with a hover card (avatar, email, plan, last seen) and "copy" |
| `Timeline` | A dated list of events with icons (a person's history, a PC's history) |
| `KeyValue` | Label / value grid for detail headers, each value copyable or linked |
| `StatusBadge` | One set of colours and words for every status (sending, paused, done, failed, new, waiting…) |
| `ConfirmDialog` | For anything that deletes or sends; typed confirmation for the dangerous ones |
| `Toast` with undo | "Pro given to Ali Khan · Undo" |
| `EmptyState`, `ErrorState`, `Skeleton` | The same look everywhere |
| `Chart` | One small chart set (line, bar, donut) in the admin theme, following the dataviz rules |

### 4.4 Quick view without losing your place

Clicking a person (or release, PC, message) in a list opens a **side panel** over the list, while the address changes to `/admin/people/[id]`. Close it and you are back at the same scroll position and filters. Reload, or open the link in a new tab, and you get the full page. This uses an intercepting route (`@modal/(.)people/[id]`). It replaces the 1,137-line modal.

### 4.5 "Everything clickable": the rules

- Every person name or email → the person. Every app name → the app. Every version → the release of that version. Every PC → the PC. Every file → the file. Every count → the list filtered by it ("212 downloads this week" → `/admin/downloads?from=…`).
- Dashboard cards, chart bars and table numbers are links.
- A row is one big link; its buttons (approve, resend…) still work on their own.
- Every page header has "Copy link".
- Every admin log entry links to the thing it changed, and every thing's history links back to the log.

## 5. The pages, in more detail

- **Dashboard:**
  - Cards: people (total, new this week), monthly active, downloads, releases going out, emails today against the limit, messages waiting, reviews waiting. Each card is clickable.
  - Charts: sign-ups and active people over 90 days, downloads per app.
  - "Latest": new people, downloads, messages and reviews, each a link.
  - The "Needs attention" box is at the top.
- **Needs attention:** everything waiting on an admin, in one list:
  - new messages and reviews to approve;
  - emails or broadcasts paused (with why);
  - email accounts full;
  - failed sends;
  - app source not loading;
  - database or cron problems;
  - releases on GitHub not yet in Admin.

  Each item has its action button.
- **Person:**
  - Header: name, email (copy, send email), organisation, country, plan, email confirmed, created and last seen, and actions (edit, give Pro, reset password, sign out everywhere, block, delete).
  - Tabs as in section 3.
  - The summary has a timeline of everything they did across apps.
- **App:** newest version, versions in use (chart), active PCs, people, downloads trend, latest releases and reviews, its settings. One template serves all seven programs.
- **PC:** its person, every program and version on it, the Toolkit, last seen, history.
- **Release:** notes (edit), download links, email status (send, test, progress), who updated so far (chart and list), and the reviews of that version.
- **Sent email / broadcast:**
  - progress;
  - the account it went out through;
  - every recipient with status and error;
  - pause, resume and stop;
  - "send again to the failed ones".
- **Email accounts:** each sending account with today's count, its limit, the reserve and its last error, plus a test-send per account.
- **System:**
  - health of the database (size and usage against the free limit), the email accounts, the nightly cron (last run, result), the app source, storage, and backups (when the backup work lands);
  - each with a button to check now.
- **Admin log:** filter by who, action and target. Each entry shows before and after values and links to the thing.

## 6. Order of work (one pull request each)

| Phase | What | Result |
|---|---|---|
| **0. Foundations** | `app/admin/layout.tsx` with the server admin check and the new shell (sidebar links, top bar, breadcrumbs); `components/admin/ui` (PageHeader, RouteTabs, DataTable, FilterBar, StatCard, EntityLink, StatusBadge, ConfirmDialog, Toast, states); `lib/admin/queries` and `lib/admin/actions` skeletons; the hash → address redirect. Every current tab gets its route at once, at first showing the existing tab component, so the addresses work from day one. | Every tab has its URL; reload / Back / new tab work |
| **1. People** | `/admin/people` with DataTable and filters; `/admin/people/[id]` and its sub-pages; the quick-view panel; EntityLink for people used everywhere. Remove `SurveyorDetailModal`. | People fully rebuilt |
| **2. Apps, PCs, Toolkit** | `/admin/apps`, the app template, `/admin/pcs/[id]`, Toolkit sub-routes. Replace AdminExcelToKml / AdminTraverse / AdminSlope / AdminProgram / AppTab / AdminToolkit. | Apps rebuilt |
| **3. Releases, broadcasts, reviews** | List and detail pages; broadcast page with live progress. Replace AdminReleases / ReleaseTools / AdminReviews. | Engage part 1 |
| **4. Messages, email, log** | Message pages with reply; email compose / sent / sent-[id] / accounts; log with before / after. Replace AdminMessages / AdminMail / AdminLog. | Engage part 2 |
| **5. Activity, downloads, files, points, usage** | DataTable lists, exports, file page with the viewer. Replace AdminActivity / AdminDownloads / AdminFiles / AdminUsage. | Data rebuilt |
| **6. Dashboard and Needs attention** | New dashboard, clickable everywhere; attention list fed by all the areas above. Replace AdminOverview / AdminTrends. | New home page |
| **7. Settings, payments, system** | Settings sections as routes; payments pages; the System page. Replace SettingsPanel / AdminPayments / SystemHealth. | System rebuilt |
| **8. Clean-up** | Delete `AdminClient.tsx` and the old tab components; drop the browser-side `adminFetch` token; remove API routes no page uses any more; Playwright smoke test that opens every route; a speed check (each page shows in under 1 s on the admin address). | Old admin gone |

Each phase ships on its own and leaves the admin working. Phases 1 to 7 can be done in any order after phase 0; the order above starts with what is used most.

## 7. Rules while rebuilding

- One page file and its parts under about 300 lines; anything longer is split.
- No page loads data it doesn't show. Lists are paged on the server (50 a page by default).
- Every change is a Server Action that checks the session, validates its input, writes the admin log and revalidates; no change without a log entry.
- Every list keeps its filters in the address; every thing has a page; every mention of a thing uses `EntityLink`.
- Words: plain and short, as in the rest of the site; no "Successfully", no exclamation marks.
- Light and dark both checked on every new page; phone width (375 px) checked on every new page.
- Tests: queries and actions get unit tests (`tests/`); every route is in the Playwright smoke test from phase 8 (added to as phases land).

## 8. Progress

- [x] Phase 0: foundations, routes for every tab, redirects from `#tab`
- [x] Phase 1: People
- [x] Phase 2: Apps, PCs, Toolkit
- [x] Phase 3: Releases, broadcasts, reviews
- [ ] Phase 4: Messages, email, log
- [ ] Phase 5: Activity, downloads, files, points, usage
- [ ] Phase 6: Dashboard and Needs attention
- [ ] Phase 7: Settings, payments, system
- [ ] Phase 8: Clean-up

### Notes from the phases done

**Phase 0** (where things are):
- `lib/admin/routes.ts`: the address of every screen, the old `#tab` → new address map, `personPath`. Tested in `tests/adminRoutes.test.ts`.
- `lib/admin/session.ts`: `requireAdmin()` for pages and the layout, `adminForAction()` for Server Actions.
- `app/admin/layout.tsx` checks the admin and draws `components/admin/AdminFrame.tsx` (menu with links, search, toasts, the person quick view, Refresh = reload the open page). The menu is `components/admin/nav.ts`.
- `app/admin/[[...path]]/page.tsx` shows every screen not yet rebuilt through `components/admin/LegacyScreen.tsx`, at its new address. A rebuilt area adds its own folder (`app/admin/people`), which takes over its addresses.
- Light / dark: `lib/admin/theme.ts`; the script that sets it before the page shows is in the root layout's `<head>`.
- Shared parts so far (`components/admin/ui`): `RouteTabs`, `StatCard`, `Pager`, `CopyButton`, `EntityLink` (`PersonLink`). Still to come as the phases need them: `DataTable`, `FilterBar` (People has its own for now), `ConfirmDialog`, toast with undo, hover card on links.

**Phase 1** (People):
- `/admin/people`: the list read on the server (`lib/admin/adminPeople.ts`), filters, sort and page in the address (`lib/admin/queries/peopleFilter.ts`, tested), numbers that filter the list, tick rows for block / unblock / sign out / export / delete, export of the filtered list, "Add a person".
- `/admin/people/[id]` and one page per part: `files`, `points`, `jobs`, `activity`, `downloads`, `devices` (Toolkit PCs), `feedback` (reviews and messages), `account` (profile, email confirmation, release emails, controls, admin changes). Read on the server by `lib/admin/queries/person.ts`, which `GET /api/admin/users/[id]` uses too. The parts are `components/admin/person/tabs/*`.
- Changes are Server Actions in `lib/admin/actions/people.ts` (save, add, delete, clear activity, delete a file or a calculation), each logged. Block, sign out, reset email and email confirmation still go through their API routes from `AccountControls` / `EmailConfirmPanel`; they move to actions with phase 7.
- Quick view: a click on a person anywhere opens `PersonPeek` and the address becomes theirs (pushState, not an intercepting route, so a person's own sub-pages are never caught by it); Back or Esc closes it, a reload opens the full page.
- `SurveyorDetailModal` and `AdminSurveyors` are gone. The screens not yet rebuilt open a person with the quick view (buttons for now; they become `PersonLink` as each is rebuilt).

**Phase 2** (Apps, PCs, Toolkit):
- `/admin/apps`: every program at a glance (`appsAtAGlance` in `lib/admin/queries/apps.ts`), 30 days against the 30 before; each number opens its list.
- `/admin/apps/[app]` with `app/admin/apps/[app]/layout.tsx` (name, newest version, links, tabs) over:
  - the overview (`components/admin/apps/AppOverviewScreen.tsx`: the app's existing screens, still loading in the browser; their numbers now link to the pages below);
  - `people`: who has it and which version, the ones behind first (`versionsInUse`), filters in the address, "Email the ones behind";
  - `pcs`: the Toolkit PCs with it and its version on each;
  - `versions`: every version with its people, PCs, downloads and release;
  - `settings`: the app's own switches (`components/admin/apps/fields.ts`), for the apps that have them.
- `/admin/pcs` and `/admin/pcs/[id]`: every PC; one PC with its person, every program against its newest version, the person's other PCs and the Toolkit's whole history on it; "Forget this PC" (Server Action, logged).
- The Survey Toolkit is an app too (`/admin/apps/toolkit`); `/admin/toolkit` and `/admin/toolkit/pcs` send there. Its accounts, activity, downloads and access parts stay at `/admin/toolkit/[part]` until phase 5.
- Shared parts added: `FilterBar` (search and drop-downs in the address), `StatusBadge`.
- Still to rebuild later: the app-specific panels inside the overviews (Traverse jobs, Slope calculations, Excel grids) load in the browser as before.

**Phase 3** (Releases, email runs, Reviews), reads in `lib/admin/queries/releases.ts`, changes in `lib/admin/actions/releases.ts`:
- `/admin/releases` (`?app=`, `?emailed=never|sending|paused|done`, search): every release with its last email; numbers for never emailed, going out, paused.
- `/admin/releases/[id]`: what the email says, Edit / Delete, "Email it" (to the app's users, the people behind, or everyone, each with how many it would reach; a test to yourself first), every email about it, who has updated to it, the reviews of that version, the versions before and after.
- `/admin/releases/emails`: every release email and review request (filters: app, kind, state).
- `/admin/broadcasts/[id]`: an email run, live while it goes out (the page watches; the server sends), Pause / Carry on / Stop, "Send again to the N it failed for", and every recipient with their state and error, filtered and paged, linked to their account.
- `/admin/releases/manage` (`?app=`): adding, importing from GitHub, review requests, a new program's introduction, the version board and opt-outs, the existing `AdminReleases` / `ReleaseTools` (still loading in the browser).
- `/admin/reviews` (`?app=&status=&stars=&comment=&sort=&q=`): each program's average and waiting count, tick many and publish / hide / back to waiting / delete, "Publish the good ones", the auto-publish rule. `/admin/reviews/[id]`: one review with its actions and the person's other reviews. `AdminReviews` is gone.
