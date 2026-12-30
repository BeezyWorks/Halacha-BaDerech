# Halacha BaDerech — project conventions

Expo (SDK 57) + Expo Router app for learning halacha on the way: Shulchan
Aruch (with nosei keilim), Mishna Berura and Kitzur Shulchan Aruch, plus
notes and bookmarks. iOS, Android and web from one codebase; web ships
first (Cloudflare). A sibling of Mikros BaDerech (Tanach) — same shell,
same conventions.

## Architecture

- **Feature-based.** Code lives in `src/features/<feature>/` (`halacha`,
  `reader`, `bookmarks`, `notes`, `history`, `settings`, `home`, `sheet`).
  `src/app/` holds
  *only* route files, each a one-line re-export of a feature screen.
- **Design system = `@beezyworks/design`**, the `packages/design` git
  submodule (BeezyWorks/design-system), shared with SiddurOneRN and the
  mishna app — one source of truth, one look. No raw colors or `style`
  props in app code; compose DL primitives (`Stack`, `Text`, `Touchable`,
  …). If something can't be built from them, add it to the DL (commit and
  push there, then bump the submodule pointer here). App-specific
  composites live in `src/components/`.
- **State via zustand**, persisted through `src/lib/storage/zustandStorage.ts`
  (AsyncStorage → localStorage on web). Never return a freshly computed
  array/object from a store selector — select the stable slice and derive in
  `useMemo` (see `SeifNoteBar`).
- **Navigation.** One flat root stack, as in Limud (no tabs): `/` Home,
  `/[sefer]` (a sefer's simanim under its hilchos),
  `/[sefer]/hilchos/[index]`, `/[sefer]/[siman]?seif=&sk=` the reader,
  `/search` (fades in over Home), `/appearance` (slides up), `/saved`,
  `/settings`, `/account/sign-in`, `/account/callback`. Not native
  full-screen modals: those got no top safe-area inset. The reader's work switch (שו״ע / ערוה״ש) changes the route's params
  in place instead of navigating.
  Old tab URLs (`/shulchan-aruch/...`, `/mishna-berura/...`) redirect.
- **No nested pressables.** RN Web renders `Pressable` as `<button>`;
  `<button>` inside `<button>` is invalid. Make the open-target and any
  action buttons siblings (see `bookmarks/components/LocationRow`).

## Content model

- **Shulchan Aruch**: four chelakim — Orach Chaim (`oc`), Yoreh Deah
  (`yd`), Even HaEzer (`eh`), Choshen Mishpat (`cm`) — with its nosei
  keilim (commentaries).
- **Mishna Berura** (`mb`): its own sefer in the content, on Orach Chaim, with
  Biur Halacha. The reader shows it as two more nosei keilim of Orach Chaim
  (`mergePage`; phone: `hooks/useSiman.useReaderSiman`, tablet: `usePage`), not
  a work of its own; `/mb/<siman>` still opens (as Orach Chaim, `?sk=` opening
  that seif katan), so old links, history and bookmarks keep working.
- **Kitzur Shulchan Aruch** (`kitzur`).
- Planned: **Tur** and **Aruch HaShulchan**. Super-commentaries (on Rashi
  etc.) were skipped.
- Content comes from Sefaria (version + license per work, shown on the About
  screen from `public/content/sources.json`). `pnpm ingest`
  (`scripts/ingest-sefaria.mjs`, Node >= 23.6) writes one bundle per siman,
  `public/content/<sefer>/<siman>.json` (type `SimanBundle` in
  `features/halacha/content/types.ts`), plus `<sefer>/index.json` (siman
  list) and `sources.json`. The catalog `features/halacha/data/catalog.json`
  (typed wrapper `catalog.ts`) is read by both the ingest and the app:
  sefarim, base versions, and works (stable camelCase ids like
  `magenAvraham`, abbreviation, Sefaria title/version per chelek, how each is
  indexed). Parsing/anchoring is pure TS in `features/halacha/content/`
  (Jest-tested): inline `<i data-commentator>` markers give each comment's
  seif and an anchor offset, matched to its dibur hamaschil for `end`.
- **Versions per sefer.** A catalog sefer may list `versions`: each
  `{ version, ranges?, licenseOverride?, note? }` (or, for Hebrew Wikisource,
  `{ source: 'wikisource', page: 'משנה ברורה על אורח חיים {siman}', ranges,
  license, url, note }`; see below). A siman is read from the
  first version whose `ranges` contain it (no `ranges` = fallback for
  everything); an empty version falls through to the next. `licenseOverride`
  (+ `note`) lets one named version pass the ingest's license check when
  Sefaria's metadata is wrong or "unknown"; the global accepted list is never
  loosened. `sources.json` records each version with its `ranges` and `note`,
  and the About screen shows them (with a link for Wikisource). Mishna Berura:
  "On Your Way" (Public Domain, Sefaria) for simanim 187-587 and 589-697;
  **Hebrew Wikisource** (CC-BY-SA) for 1-186 and 588, where Sefaria has no
  usable text.
- **Wikisource MB source.** `scripts/lib/wikisource.mjs` fetches wikitext
  politely (descriptive User-Agent, serial requests, `maxlag=5`, batched titles,
  backoff on 429/non-JSON, raw cache in git-ignored `scripts/.cache/wikisource/`).
  `content/wikisource.ts` (pure, Jest-tested) parses a page into MB `Unit`s
  (`n` = sk, `saSeif` from the `===סעיף X===` header or `<קטע התחלה=X/>`,
  `dh` from `{{משע|מב|<sk>|<DH>}}` plus any bold continuation). Templates:
  `משע` (structure), `ררר`/`ממ …`/`להשלים`/`תוכן עניינים שטוח`/header (dropped),
  `צ`/`קטן`/`ב`/`מקור` (their text); unknown ones are dropped and logged.
  Older pages use `'''(א) DH''' — body`; text before a seif's first sk becomes
  an unnumbered unit (`n: 0`, no label); `==משנת סופרים==` after siman 36's seifim
  and stub text like "אין" are dropped. `buildMbBundle({ mbUnits })` anchors by
  the OC text's own MB markers (the marker's seif wins over a misfiled Wikisource
  header) and records alignment in the stats (`mbSkNoMarker`, `mbMarkerNoSk`,
  `mbSeifDisagree`; `--stats` prints them). Alignment on 1-186 + 588: 4426 of
  4428 OC markers have a seif katan (missing in the source: 8 sk לב, 153 sk ק),
  none the other way; 178 of 187 simanim align perfectly; Wikisource's seif
  headers disagree with the OC text for 25 sk in 8 simanim (58, 63, 92, 125,
  154, 160, 174); `end` found for 95.1%. Wikisource page order is irregular in
  8, 125 and 153 (sk skipped/out of order; the bundle sorts by sk).
- **Mishna Berura coverage.** Every siman has MB text, and Biur Halacha is
  fetched for every siman, so the catalog has no MB `coverage` (the list shows
  no gap note).
  Sha'ar HaTziyun is on neither Sefaria nor Wikisource in usable form.
- Navigation is **sefer → siman → seif**. On phones a seif's nosei keilim are
  read in the **seif viewer** (`halacha/viewer/`), in the root `SheetRoot`
  (DL `BottomSheetModal`): opened by the seif's letter, its "ט״ז 2 · מ״א 1"
  summary (`reader/Marginalia`) or a tapped dibur hamaschil, it pages between
  the siman's seifim like the mishna app's detail (header `PagerPill`, and the note and
  bookmark in a `GlassPill` as on the tablet page,
  a `ViewPager` of pages, `seifViewerStore` shared by header and pages since the
  header is captured when shown). A page is the seif pinned in a `SplitPane`
  over its nosei keilim (`SeifPanel`; on Orach Chaim the MB and Biur Halacha
  first, `colors.WORK_ORDER`), with the seif's note in a floating DL `NoteBar`
  (`notes/SeifNoteBar`, one note per seif: `setSeifNote`), shown when the seif has a
  note or the header's note button opened its editor (`noteOpen`; no "Add a note…"
  row). `KeyboardAvoider` keeps the editor above the keyboard (on web too). Tapping a dibur
  hamaschil in the pinned seif washes every work on it (`Run.also`, as on the
  tablet page) and scrolls to the first; when several share it, a row of them
  under the divider jumps between them (`CommentaryPanel`). Tapping a comment washes
  it and the words it quotes in the seif. Closing leaves the
  reader at the seif paged to. The nosei keilim no longer open inline.
- Locations are `{ sefer, siman, seif }` (`features/halacha/types.ts`;
  `sefer` is one of `oc | yd | eh | cm | mb | kitzur`). Bookmarks, notes
  and history all attach to a `SeifLocation`.
- Home: search-or-go-to field with Saved/Settings; a Continue card (last
  location) beside Today (Hebcal's Aruch HaShulchan, Kitzur and Daf HaYomi
  B'Halacha, `home/yomi.ts`); one card with a tab per chelek and the Kitzur
  (DL icons) over the selected one's hilchos (`data/hilchos.json` from `scripts/fetch-hilchos.mjs`,
  Kitzur links in `data/kitzurLinks.ts`). The Kitzur has no sections of its
  own; `data/kitzurSections.ts` groups its simanim by area of halacha by hand,
  and `hilchosOf('kitzur')` returns them, so it browses like a chelek (home
  tab, `/kitzur`, siman picker). A sefer's page lists its simanim under those
  headings. `halacha/works.ts` maps sefarim to
  chelakim and works (sa/mb/ahs); a siman opens in the work last read in its
  chelek where that work has it.
- Reader (`halacha/screens/ReaderScreen.tsx`, `halacha/reader/`): work switch,
  layer chips, fixed under the header (English is stored as the pseudo-work `english` in the
  commentary store), seifim with hairline dividers, each with its nosei keilim's
  summary, the seif viewer from a seif (above), a floating siman/seif pill with a
  seif grid and siman picker (opens at the current siman), and a link to the next siman at the end.
  The header's pill bookmarks the seif being read (`ReaderMenu bookmark`). A covered siman that
  fails to load offers Retry (`error`, not `missing`: `hooks/useSiman`). Bookmark and note deletes
  show Undo (`features/toast`). Screens use the DL `Screen edgeToEdge`: pin things to the bottom
  with `useScreenBottomInset()`. The recent list keeps one place per siman and shows on the empty
  search screen. Appearance settings live in `preferencesStore` (v3: theme as in
  Siddur, Hebrew/commentary/English type, display toggles).
- **Tablet page** (`screens/ReaderRoute` → `PageReaderScreen`, `halacha/page/`): at >= 700pt a
  Shulchan Aruch siman opens as a page: the text in the middle, each enabled mefaresh in its own
  panel. `page/panels.ts` fills slots by a fixed priority per chelek (OC: ט״ז, מג״א, מ״ב, ביה״ל,
  באה״ט, שע״ת, …; YD: ש״ך, ט״ז, …): the right column, the left column (both only at >= 1000pt),
  then the band below in one, two and three columns; past that the last column takes the rest as
  tabs. Panels maximize (a column to half the width, a band column to 70% of the height, folding
  its neighbours; diagonal-arrow icons) and minimize to a strip at their edge (panel-close/open
  icons). The MB and Biur Halacha are panels on Orach Chaim (`page/pageData.mergePage`), so the
  switch is only שו״ע / ערוה״ש there. The siman/seif pill is in the header, and the current
  seif's notes and bookmark share one glass pill (`components/GlassPill`, as the DL `Header`
  groups its actions) beside Appearance; notes open in the sheet
  (`notes/components/NotesButton`). There is no seif viewer here. Panels scroll on their own and
  follow the seif at the reading line; a marker in the text scrolls its panel to the comment, a
  comment washes its DH in the text. Kitzur and Aruch HaShulchan keep the reading column.
- **Offline.** Native apps work fully offline: `pnpm pack:native`
  (`scripts/pack-native.mjs`) packs public/content into one SQLite file per
  sefer in `assets/content/*.db` (plus `common.db`), zlib-compressed JSON
  keyed by content path, and writes `reader/services/dbAssets.ts` with a
  content-hash version per file. `contentRepository.ts` (native) copies a db
  out of the bundle once per version (expo-sqlite) and reads from it;
  `contentRepository.web.ts` fetches `/content`. Rerun pack:native after any
  ingest or `build-search`, and commit the .db files (~71 MB).
- Search (`features/search`): references via `parseRef`, headings, and a
  sharded word index (`scripts/build-search.mjs` →
  `public/content/search/<sefer>/<shard>.json`; rebuild after any ingest).
- English: `scripts/ingest-english.mjs` sets `unit.en` from openly licensed
  Sefaria translations.
- Aruch HaShulchan: sefarim `ahs-oc|yd|eh|cm`, plain seifim; copyrighted
  simanim (YD 123-182, 203-239, 332; EH 66-118) are absent (coverage).
- **Share** (`features/share`): a seif's link and QR code in the sheet (`useShareSeif`,
  `ShareCard`): the DL `QRCode` with the app's logo (`qrLogo` in `ThemeRoot`,
  `assets/images/qr-logo.png`), Share link, Copy link (expo-clipboard), and the QR as an image
  (download on web, share sheet on iOS). Links are `/<sefer>/<siman>?seif=` on the page's origin
  on web and `SITE_URL` (`EXPO_PUBLIC_SITE_URL`) on native. From the seif viewer's pill
  (`ShareButton`, over the viewer) and the reader's overflow menu.
- No progress tracking (deliberately); the reading history (Continue card, recent places) is the
  closest thing, and it syncs.
- **Accounts and sync** (`features/account`, ported from Limud BaDerech): the shared BeezyWorks
  Accounts service (`auth.baderech.app`, repo BeezyWorksAccounts; its README is the contract),
  Apple (system sheet on iOS), Google and email + password. Bearer token in Keychain/Keystore
  (native) or localStorage (web). The account card heads Settings; `/account/sign-in` and
  `/account/callback` are the routes; `AccountHost` (in `SheetRoot`) restores the session.
  One JSON doc in the account's `/api/data/halacha` record (`services/snapshot.ts`): history
  (last place + recent, timed by `at`), bookmarks (keyed by location, so one seif bookmarked on
  two devices is one bookmark), notes (by id), nosei keilim per sefer, and appearance settings
  (theme, content type, commentary face, English, nikud, Rema in Rashi, work per chelek). The
  Home tab and the seif panel split stay on the device. Every exchange is a three-way merge
  (`services/merge.ts`, Jest-tested) against the last agreed record. To sync a new field, add it to
  `SyncDoc`, `snapshot.ts` and `merge.ts`; bump `SYNC_DOC_VERSION` only for breaking shape changes.
  The service must list `halachabaderech://` and `https://halacha.baderech.app` in
  `TRUSTED_ORIGINS` and `com.beezyworks.halachabaderech` in `APPLE_APP_BUNDLE_IDS`.
- The app is free/non-commercial, so CC-BY-NC versions are allowed;
  publisher-copyright versions never are.

## Dictionary

Long-press a word (web: hold or right-click) for the shared `@beezyworks/dictionary` card (git
submodule `packages/dictionary`, BeezyWorks/dictionary; Mikros BaDerech and the mishna app use it too).
A small floating card (DL `FloatingCard`) shows the gloss and the word fades while it is open, and "More" opens the full entry. Both open in `SheetRoot`'s overlay, over
the seif viewer if one is open. `features/dictionary/DictionaryRoot` wraps the app and its sheets
(`SheetRoot Wrapper`). The reader engine's `Words` splits text into long-pressable spans by the
package's token rule; `UnitText`, `CommentaryPanel` (`wordsFor`) and
`PagePanel` take a `WordsTarget` from `halacha/words.ts`: a scope unique per rendered copy, a
Sefaria ref (must be a real title, or Sefaria returns nothing) and a Hebrew label. **Online only**:
the texts are unpointed and the shared lexicon is keyed by pointed forms, so lookups go to
Sefaria's live dictionaries. Offline, the card says nothing was found.

## Reader engine (`src/features/reader`)

Generic and structural, so the same engine can serve Mikros BaDerech, the
mishna app and a Rambam app: input shapes are `ReaderUnit`, `ReaderMark`,
`ReaderAnchor` and `ReaderComment` (`engine/types.ts`), offsets are UTF-16
indices. Pure functions: `buildRuns(text, marks, spans)` (styled runs),
`visibleAnchors` (anchors of enabled works, `end` or an implicit end),
`groupComments` / `indexComments` / `worksWithComments`. Components:
`UnitText` (runs, tappable colored spans, superscript markers) and
`CommentaryPanel` (per-work chips, comments, scrolls to a tapped DH);
hooks: `useScrollRegistry` (register block y's, `scrollToKeys`);
`services/contentRepository.loadContent` fetches JSON from `/content`
(`EXPO_PUBLIC_CONTENT_BASE_URL` prefix). Halacha-specific glue lives in
`features/halacha` (`runs.ts`, `components/*Reader`, `SeifPanel`).
To reuse: map your units/comments to the Reader* shapes, give each work a
`WorkStyle` (categorical palette color), render `UnitText`.

## Design system additions

The app's header face is Frank Ruhl Libre (as Limud); Cardo's bold draws
only some Hebrew letters bold.

Added to `@beezyworks/design` for this app: a categorical palette (18 hues
with light/dark values, used for per-work colors), `Text` props `underline`,
`highlight` and `superscript`, and `ScrollStack` `scrollRef` (programmatic
scrolling).

## Known gaps

- Sha'ar HaTziyun is not on Sefaria; Hebrew Wikisource has an index of ~700
  links but only 7 pages (simanim 1-4, 123, 202, 233), mostly source-abbreviation
  lists or short excerpts, so it was not ingested. Yoreh Deah 169 has no text (skipped).
- The Tur is planned; super-commentaries were skipped.
- Mishna Berura simanim 1-186 and 588 come from Wikisource and so are only as good as it
  is: sk 32 of siman 8 and sk 100 of siman 153 are missing there, and siman 36's
  Mishnat Sofrim appendix is not included.
- No EAS project is linked yet.
- `dist` is ~2.7k files / ~160 MB (content ~137 MB); Cloudflare allows 20k
  files and 25 MiB per file.

## Running

```
git submodule update --init
pnpm install
pnpm web             # dev server
pnpm typecheck && pnpm test
pnpm ingest          # refresh content from Sefaria (resumable; usage in the file header)
node scripts/ingest-sefaria.mjs --sefer mb --simanim 1-186,588   # a subset; --force, --stats (MB alignment report)
pnpm pack:native     # pack content into assets/content/*.db for the native apps
pnpm deploy:web      # expo export + wrangler deploy (Cloudflare)
```

Package manager is pnpm.

## Commits & releases

[Conventional Commits](https://www.conventionalcommits.org/) are enforced
locally (husky `commit-msg` → commitlint) and in CI (commitlint on PR
commits, semantic PR titles since squash-merge uses the title).
`<type>(<scope>): <summary>` — imperative, lowercase, no trailing period.
semantic-release runs on every push to `main`: computes the version from
the commits, updates `CHANGELOG.md`, `package.json` and `app.json`
(`scripts/sync-app-version.mjs`), tags, and creates the GitHub release.
