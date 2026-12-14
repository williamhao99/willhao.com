# willhao.com

Personal site. Next.js 16, React 19, TypeScript 5 (strict), CSS Modules. Meant to last: keep it minimal, consistent and lean.

## Strict TypeScript (WILL BREAK BUILD)

- `noUncheckedIndexedAccess: true` - `array[i]` returns `T | undefined`. Guard clauses (`if (!item) continue;`) are **required**, not defensive.
- `exactOptionalPropertyTypes: true` - cannot assign `undefined` to optional properties. Use `delete obj.prop` or omit the property entirely.
- `verbatimModuleSyntax: true` - must use `import type { Foo }` for type-only imports.

## Code Conventions

- No arrow functions, ternaries, switch, template literals or array iteration methods (lint errors). Use `function` declarations, `if/else`, `+`, and `for` loops with `if (!item) continue;` after every indexed access.
- Comments: default to none. Keep only what you would type by hand: 1-3 word section labels, format hints, a note in an otherwise-empty `catch`, and terse do-not-break notes. Plain hyphen ` - `, never an em dash.
- CSS variables for all values (no hardcoded px/rem/colors). Media and container queries are the exception: range syntax in `em`, so they follow the reader's font size. Media: `width <= 35em` = phones, `width <= 50em` = the back link moves above the title. Containers catch large text: the knight (20em, 23em above phone widths), ledger dates (10em) and Spotify's status line (15em).
- CSS cascade: element defaults in `globals.css` are wrapped in `:where()` (zero specificity), so module classes always win. Opt-in global classes: `.page`, `.main`, `.visually-hidden`, `.subheading` (a row's name), `.caption` (small muted text: dates, stat labels, Spotify's artist line, the footer), `.prose` (with `.deck`, `.meta`, `.back`). Modules pull them in with `composes: caption from global`. Within the defaults, source order decides ties.
- Lean: prefer the smallest change that works, change a value rather than add a rule, and do not add helpers or abstractions for two or three near-copies.

## Component & Import Conventions

- `@/` path alias for all imports. Only exception: CSS modules use relative `./`
- Components live in their own directory: `components/{name}/{Name}.tsx`, plus `{Name}.module.css` only if it needs styles
- Every list of rows uses the ledger classes; pages and widgets import `@/components/ledger/Ledger.module.css` directly for row markup. A row is the `.when` date, then the name as a heading (`h2` with `className="subheading"` on index pages, `h3` under a home section heading), then a `<p>`
- Pages are server components by default. Add `"use client"` only when using hooks/interactivity.
- Never put `.visually-hidden` text inside an element that truncates with an ellipsis: it sits past the cut text and widens the page. Use `aria-label` there.
- Static `metadata` export on every page (not `generateMetadata`); the root layout adds ` - Will Hao` to titles. Every page except home sets `alternates.canonical` and an `openGraph` with `url`, `siteName: "Will Hao"` and `type` (`"article"` for posts and writeups, `"website"` for index pages): a page's `openGraph` replaces the root one. No `openGraph.title` or `description` and no `twitter` block - Next fills them in.
- Index pages (home, Projects, Blog) have no description on purpose. Articles set `description`.
- Every page segment needs its own `opengraph-image.tsx` or it ships no `og:image`: a one-line re-export of `@/app/opengraph-image`, or a custom card. Do NOT use `openGraph.images` instead - it silently overrides a segment's card file.

## Layout and Spacing

One 680px column (`--column`) with one left edge on every page. Plain navy background, three text colors (`--color-heading` for titles and row names, `--color-body`, `--color-muted` for captions) plus `--color-accent` on hover. `--color-award` (gold) is only for project award lines. `--color-live` is only for Spotify's status dot while a song is playing; its slow pulse is the site's only motion. `--color-knight*` is only for the 404's pixel digits. Space Grotesk for text; Newsreader for the name, page titles and section headings. No cards, icons or decoration: the pixel knight (home header, and "4 knight 4" on the 404) is the only art.

Spacing is one rule per job, identical on every page. If you change one, change it everywhere:

| Job | Value |
|---|---|
| Window top to title, and footer to window bottom | `--page-top` (72, 48 on phones) |
| Under a page title | `--space-18` (the `h1` margin); 10 before an article's `.deck` |
| Before a section, an article body, or the footer | `--space-32` |
| Under a section heading, or a paragraph that introduces a list | `--space-10` |
| Between rows and between paragraphs | `--space-18` (`<Ledger>` lists, prose); 10 for the tight live rows on desktop |
| Header links and knight | 28 apart; 18 on phones; no knight under about 356px (header under 20em) |

- Home header: the name sits on the baseline; the links and the knight are centered on the name's capitals (`--name-cap`, `--link-cap`, `--knight-drop` in `app/page.module.css`). Measure the knight from its visible pixels - its outline is the background color. To resize it, change `--knight-pixel` (whole pixels) and the image's `width`/`height` together.
- Underlined web links open in a new tab and include hidden "(opens in new tab)" text. The underlined footer `mailto:` link opens a mail app. The underlined "Try again" action is a button. Arrows mark internal navigation, except in the home header.
- Live rows: Chess and osu! are one line of value + caption label pairs, `--space-24` apart (on phones two per line, one below 360px or with larger text); their label link covers the row. Spotify is the title (links to the song when Spotify gives one), then the artist, a dot and the status (`playing now`, `paused`, `played 3h ago`, `played recently`, each optionally `(retrying)`); on phones (or a track column under 15em) the status takes a third line, so every song gives the same height. Its label links to the profile. The dot is green only while confirmed playing.
- Inner pages open with `<BackLink>`, which goes up one level: an arrow left of the title, or the arrow and its destination above the title at 50em and under. `{...HOME_LINK}` goes home; an article defines `const BACK_LINK = { href, label, destination }` and also ends with `<nav className="back"><BackLink {...BACK_LINK} variant="inline" /></nav>`. The 404 has only the inline link home.
- Judge spacing from rendered pages (baseline to cap top, at desktop and phone widths), not from CSS boxes.

## Task: Add a Blog Post

1. Copy `dev/blog-post-template.tsx` to `app/blog/{slug}/page.tsx` and fill in the metadata (`type: "article"`), title, `.deck`, `.meta` and body. Drop unused imports and run `npm run format`. Images fill the column (use 1360px wide).
2. Add an entry to `app/blog/blogs.ts` - `{ title, slug, excerpt, date (Mon DD YYYY), lastModified (YYYY-MM-DD), link: "/blog/{slug}" }`. The blog index, the sitemap, the view counter and the view API all read from it; the index is `noindex` only while there are no posts. Reference: `app/blog/hello-world/`
3. Create `app/blog/{slug}/opengraph-image.tsx`: the one-line re-export, or a custom card.

## Task: Add a Project

1. Add an entry to `app/projects/projects.ts` - `{ title, description, date }`, optional `link`, `award`, `featured`. No `link` renders a plain row (private work). An external `link` is underlined; `featured: true` also shows it on the home page.
2. For a writeup on this site: create `app/projects/{slug}/page.tsx` (see `ut-math-drp/`) with article metadata, a `BACK_LINK` to `/projects` for the top `<BackLink>` and the closing `<nav className="back">`, and an `opengraph-image.tsx` re-export. Set the entry's `link` to `/projects/{slug}` and add the page to `app/sitemap.ts`.

## Live Rows

Spotify, Chess and osu! share one path:

- `instrumentation.ts` shares the caches through `lib/data/live.ts` (`shareLive`), starts the timers and warms the caches. In production it refreshes Spotify every 2s and Chess and osu! every 60s. Development only fetches public Chess data. Nothing else may call those APIs.
- The home page and `/api/live` only read memory (`getCachedLive()`). Both are `force-dynamic`; without it (Cache Components) they would be prebuilt empty, and `await connection()` is the replacement.
- `components/liveRows/LiveRows.tsx` polls `/api/live` every 2s (one request at a time, paused while the tab is hidden), keeps the last value when a poll has none, and feeds the three plain rows in `components/widgets/`.
- The build gives every page and route its own copy of a module, and copies do not share memory. So outside `instrumentation.ts` import only **types** from the three data modules (lint error otherwise); `live.ts` hands out the one real copy through `globalThis`.
- After a Next upgrade, check it still works: `curl -s https://willhao.com/ | grep -o 'aria-label="osu! stats[^"]*"'` must show numbers, not dashes, and `curl -s https://willhao.com/api/live` must show values, not nulls.

Read `docs/spotify-api.md` before touching `lib/data/spotify.ts`, and simulate old against new.

## Task: Add a Live Row

1. **Data** `lib/data/{name}.ts` - export the interface, `getCached*()` (last good value) and `fetch*()` (refreshes it; logs its own errors, never throws). Reference: `lib/data/osu.ts`
2. **Share** - add the field to `LiveData` in `lib/data/live.ts`. In `instrumentation.ts`, include it in `getLive`, start its timer and warm the cache. Add `**/lib/data/{name}` to the `@typescript-eslint/no-restricted-imports` group in `eslint.config.mjs` so other modules can import only its types.
3. **Row** `components/widgets/{name}/{Name}Widget.tsx` - plain component, `data: T | null` prop (`null` = dashes), a ledger row whose label is the link. Reference: `components/widgets/osu/OsuWidget.tsx`
4. **Merge and render** in `components/liveRows/LiveRows.tsx`

## Task: Add a Top-Level Page

1. Create `app/{name}/page.tsx` (static `metadata`, `<BackLink {...HOME_LINK} />`, an `h1`) and `app/{name}/opengraph-image.tsx`
2. Add the link to the header `<nav>` in `app/page.tsx` and check the header still fits at 320px
3. Add it to `app/sitemap.ts`
4. For a view count: add the path to `buildSlugMap()` in `components/viewCounter/ViewCounter.tsx` and the key to `buildValidSlugs()` in `app/api/views/[slug]/route.ts` (writeups and posts are picked up from `projects.ts` and `blogs.ts`)

## View Counts

One `<ViewCounter>` in the footer, keyed by pathname. Keys: `home`, `projects`, `blog`, `projects-{slug}` for writeups and `blog-{slug}` for posts. The totals live in Firebase under `views/{key}`, so renaming a key means moving its total too.

## Key Files

```
app/globals.css                    # Design tokens, element defaults, page frame, .prose
app/layout.tsx                     # Root layout, fonts, metadata template, footer
app/page.tsx + page.module.css     # Home: header, intro, Experience, Featured projects, Interests
app/projects/projects.ts           # Project data (home, Projects page, view counter)
app/blog/blogs.ts                  # Blog post data (index, sitemap, view counter)
app/status.module.css              # 404 art and the error page's "Try again"
app/sitemap.ts                     # Static pages listed by hand; posts come from blogs.ts
components/ledger/                 # The one list pattern: date column + name + detail
components/projectRows/            # Project rows (home and Projects page)
components/backLink/               # Back link: top of inner pages, end of articles, 404
components/footer/, viewCounter/   # Footer links and the page's view count
components/liveRows/, widgets/     # The one poll of /api/live and the three rows it feeds
lib/data/                          # Fetchers and caches; live.ts shares them; views.ts + lib/firebase.ts for counts
instrumentation.ts                 # Server startup: shares, refreshes and warms the live data
dev/blog-post-template.tsx         # Blog post starter
dev/favicons/                      # Icon sources and BRAND.md; exports live in public/favicons/
docs/spotify-api.md                # Spotify quota notes
scripts/spotify-auth.js            # Spotify re-auth + deploy of the new token (~every 6 months)
next.config.js                     # Redirects (/about, /works/*), image cache and security headers; no image optimizer
.github/workflows/deploy.yml       # Push to main = production deploy
```

## Writing

- Concise, professional, no diary-style writing; show work, not musings
- Blog posts: technical and generalizable, with concrete examples and specific numbers
- Use the owner's wording verbatim for site copy and let text wrap naturally

## Development

```bash
npm run dev          # Local preview with public Chess data only
npm run build        # Production build
npm run format       # Prettier (write mode)
npm run lint         # ESLint
npm run type-check   # TypeScript check
npm run spotify-auth # Re-mint the Spotify refresh token and deploy it
```

Lint, type-check and build must pass before considering work done (deploy.yml gates on all three; every push to main deploys).

Spotify and osu! polling, Firebase view counts and Google Analytics run only in production. `next dev` leaves environment variables intact and fetches only public Chess data. Spotify shares quota across apps on the same account.

For local production builds and previews, use a clean copy without environment files and clear `FIREBASE_*`, `SPOTIFY_*`, `OSU_*` and `GA_MEASUREMENT_ID` in the build and server processes. Stub `/api/views/**` in browser tests to avoid real views.

## Git

- Never commit unless explicitly asked
- Messages: minimal single-line imperative matching past style (`git log --oneline`) - no body
- No Co-Authored-By or "Generated with" watermarks in commits or PRs
- Branches besides `main`: `old-assets` (retired icons and images, never deployed), `chess-post` (the unpublished chess post: board, draft and outline), `main-legacy` (the 2025 site)

## Monitoring

Routine VM and dependency maintenance: run `/maintain` (skill in `.claude/skills/maintain/`; checks first, changes only what you approve).

UptimeRobot pings `/api/health` every 5 min, and the deploy workflow polls it after `pm2 reload` to fail bad deploys. Don't rename or delete `app/api/health/route.ts`.
