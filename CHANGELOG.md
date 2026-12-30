# Changelog

All notable changes to HomeDash will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Edit or delete personal Microsoft appointments in the agenda and month view.
  Recurring changes affect one occurrence. Meetings with attendees stay read-only.
- Edit Microsoft To Do tasks and confirm deletion across devices. HomeDash now
  adds a five-minute Microsoft To Do sync on startup, including upgrades. Adjust
  or disable it in Scheduled Jobs. No new credentials are required.

### Changed

- Updated the `ui-craft` agent skill to 1.4.2: component rules (charts, timelines,
  streaks, chat, voice, maps, form controls), six motion patterns, an opt-in
  landing-page pattern (it asks which pages it applies to), and sweep checks for
  unlabelled charts, nav links with mixed icons and focus rings clipped by an
  overflow container.

## [3.4.13] - 2026-12-27

**Breaking change for existing Microsoft work or school connections:** Calendar
and To Do stop syncing at the next token renewal. Reconnecting cannot restore
those accounts. Disconnect them in Settings → Integrations → Accounts. For a
personal account, use Reconnect instead to preserve existing widget links.

### Added

- **Personal Microsoft accounts:** Connect Calendar and To Do with a device code
  over the LAN. Set `MICROSOFT_CLIENT_ID` and enable public client flows on the
  app registration. Work and school accounts are not supported. See
  [setup and reconnect instructions](docs/getting-started.md#microsoft-calendar-and-to-do-entra-id--azure-ad).
- **Calendar:** Select and locally rename Outlook calendars, create events,
  open invitation links and mark birthday sources with cake icons.
- **To Do:** Add Microsoft tasks, collapse lists, filter completed tasks and
  load more items per list.

### Changed

- Widget configuration keeps Save visible and asks before discarding edits.
  Calendar display options replace Compact and Expanded with a location switch.

- **Developer tooling**: `ui-craft` skill 1.3.0 adds a loading pass to UI audits:
  API requests are slowed so spinners, skeletons, loading flashes and the
  loading-to-loaded shift are checked. No change to the app.

### Changed

- **Developer tooling**: `ui-craft` skill 1.2.2 adds rules for nav heading
  alignment, slide-over detail panels, accepting formatted input, sortable
  headers, inline edit, loading skeletons and four motion patterns, plus three
  new sweep checks, and fixes the static scan so it counts correctly without
  ripgrep and leaves token files out of the raw-colour count. No change to the
  app.

## [3.4.10] - 2026-12-25

### Fixed

- **Accessibility**: every Settings label is linked to its control, so screen
  readers name each field and tapping a label focuses it (#153).
- **Accessibility**: a "Skip to content" link, one heading that names each view,
  browser tab titles like "Users · Settings · HomeDash", heading levels that no
  longer skip, and dashboard tiles that are focused in the order they appear
  (#154).
- **Mobile**: text fields no longer zoom the page on iPhone, and buttons, fields
  and menu items in the header, Settings, login and dialogs are at least 44 px
  on touch screens. The Theme picker no longer overflows its card on narrow
  phones (#153, #157).
- **Contrast**: faint helper text on tiles ("Empty", sync times) now meets
  WCAG AA (#153).
- **Tests**: the calendar agenda end-to-end test no longer fails when its bin
  date lands on a Sunday (it sent weekday 0; the API expects 1–7).
- **Navigation**: the browser or phone Back button now closes an open tile
  settings dialog, the widget picker, or the Create User, Create Dashboard and
  Import Dashboard dialogs instead of leaving the page. Each of these has its
  own link (for example `?tile=…` or `?dialog=create-user`) that opens it
  directly (#155).
- **Mobile**: dashboard cards in Settings no longer overflow narrow phones; Edit
  stays on the card and Set as active, Export, Duplicate and Delete move into a
  ⋯ menu. Backup restore commands wrap instead of scrolling sideways, the
  scheduled-jobs table shows a shadow when more columns are off-screen, tile
  names in Widgets settings wrap instead of being cut off, and every row in the
  mobile menu lines up with an icon (#160).

### Changed

- **Dashboard grid**: "Fit to screen" dashboards keep the arrangement you built
  on laptop screens from 1,280 px wide. Columns narrow instead of tiles
  reflowing into a different layout. On tablets, tiles that get narrower also
  get shorter, so wide tiles no longer turn into tall, thin columns (#158).
- **About**: Settings → About shows the latest three releases (newest
  expanded, the others collapsed) instead of the entire changelog, with the
  "View full changelog on GitHub" link beside the heading (#156).
- **Theme**: new users now follow the device's light or dark setting by
  default. Existing users keep their saved choice (#159).
- **Developer tooling**: the repository's Copilot skills now use `ui-craft` for
  UI review (replacing `design-taste`, `emil-design-eng` and
  `review-animations`) and add `web-performance`. No change to the app.
- **Developer tooling**: `ui-craft` skill 1.1.0 adds the sticky identity-column
  rule for wide tables on phones and a probe that scrolls each table sideways.
  No change to the app.

## [3.4.5] - 2026-12-21

### Added

- **Docker widget** (#27): when a widget shows several hosts, each host header
  shows its running and stopped counts and can be clicked or tapped to collapse
  the group to that one row. Each widget remembers which groups are collapsed on
  that device. A host that can't be reached shows "Unavailable" in its header.

### Changed

- **Releases** (#29): **Promote to Release** now moves the `[Unreleased]`
  entries in `CHANGELOG.md` under the new version and date, and uses them as the
  GitHub Release notes. A separate "prepare release" pull request is no longer
  needed.

### Fixed

- **System Status** (#142): a service that is Down because it refused the
  connection, failed DNS or timed out no longer shows a misleading "0ms"
  response time. A service that answers with the wrong status code still shows
  its real response time.
- **Media widgets** (#120): the compact Spotify tile opens its player from a
  real button, so it can be reached with the keyboard and is announced by
  screen readers. Clicking **Retry** no longer opens the player. Compact album
  art in the Sonos and Spotify widgets now fits tall, narrow tiles, and
  tabbing to **Pause** no longer shifts the tile sideways.

## [3.4.0] - 2026-12-22

### Added

- **Change widget settings without Edit Mode** (#20): admins can open a tile's
  settings from a gear button on the live dashboard, or from the new tile list
  in **Settings → Widgets**. **Save** applies widgets, visibility, title,
  border and background straight away without touching the layout. Position
  and size still change only in Edit Mode. If the tile changed elsewhere since
  you opened it, the save is refused rather than overwriting the other change.
  Also fixed: reopening a tile's settings after **Cancel** showed the canceled
  values.

- **Reduce motion and pause controls** (#63): weather, header and Pi-hole
  effects now stay still when your system asks for reduced motion. A new
  **Reduce motion** switch in **Settings → General** does the same on just
  this device, for example a wall tablet. Photo Frame has a **Pause
  slideshow** button that works with touch and keyboard, not only on hover.
- **Move and resize tiles without dragging** (#61): in Edit Mode each tile
  has a **Move or resize** button. Its menu moves the tile one cell at a time
  and makes it wider, narrower, taller or shorter. Arrow keys move it and
  Shift with the arrow keys resizes it. Every change is announced, and so is
  the reason when a move isn't possible (the edge of the grid, the widget's
  minimum size, or another tile in the way).
- **Kiosk mode** (#10): open `/kiosk` on a wall-mounted touch display for a
  full-screen view of your web dashboard, scaled to fit with no scrolling,
  with large Sleep and Exit buttons. Displays sleep on a schedule set in the
  URL (23:00 to 06:00 by default) behind a dim clock and stop polling until
  tapped. The screen is kept on while awake, and if the server goes away the
  last dashboard stays up and refreshes when it is back. Existing desktop and
  phone views are unchanged.

### Changed

- **Pi-hole layout** (#28): panels now reflow to the tile's width instead of
  the screen's, so narrow tiles stack rather than squeeze. Labels stay on one
  line with their values, long labels are cut short with a tooltip, and wide
  panels show their stats in two columns. Large counts no longer show as
  `1000.0K`.
- **Larger text and touch targets** (#64): widget text is now at least
  12 px. Small controls in Pi-hole, Docker, the calendar and Sonos grouping
  are at least 24 px, and 44 px on touch screens. The Pi-hole duration
  buttons wrap on narrow tiles and end with a named **Cancel** button.
- **Clearer status and control labels** (#62): System Status shows **Up**,
  **Down** or **Unknown** as text with an icon, not a coloured dot alone.
  Every Spotify control has a name, and Play and Pause say which one they are.
  Stocks groups announce whether they are expanded. Adding a Todo task uses a
  labelled form with an add button and a visible focus ring.
- **Playwright failures keep their evidence** (#134): when the E2E check
  fails on a pull request, CI uploads the HTML report, traces and screenshots
  as a `playwright-report` artifact for seven days.
- **Full-screen views behave like dialogs** (#60): the Sonos controller, the
  calendar month view and the screensaver now share one dialog behaviour.
  Focus moves into the view and stays there, Escape closes it, the page behind
  can't be reached by keyboard or screen reader, and focus returns to where
  you were. The screensaver can now be dismissed from the keyboard, and
  notifications stay announced while a full-screen view is open.
- **Reordering widgets in a placeholder** (#51): use the **Move up** and
  **Move down** buttons, the same as settings lists, instead of dragging.
  Moves are announced to screen readers and focus stays on the moved widget.
  The separate drag-and-drop library is removed, and the widget editor's code
  drops from 117 KB to 21 KB (36 KB to 6 KB gzip).
- **Widgets you can't see stop polling** (#52): tiles scrolled off screen or
  under the screensaver no longer call their services, in addition to the
  existing pause for hidden tabs. A tile you come back to refreshes straight
  away if its data is out of date. System Status checks are shared for
  15 seconds, so several open dashboards probe each service once.
- **Faster Settings and dashboard loading** (#53): each settings section loads
  the first time you open it, and the changelog loads only when you open
  About. The Settings page code drops from 208 KB to 13 KB, and the code
  shared by every page drops from 157 KB to 117 KB (53 KB to 37 KB gzip). If
  HomeDash is updated while Settings is open, a section that can't load asks
  you to reload, including in Firefox.
- **Less blocking work** (#54): the dashboard no longer re-renders on every
  mouse move while you use it, and photo folders are scanned without
  blocking other requests (two scans of the same source now share one pass).
  Listing groups and saving layouts also use fewer database queries.
- **Clearer theme tokens and focus** (#79): light mode now uses an off-white
  page behind white cards, and form control borders are clearly visible.
  Dark-mode cards and menus sit slightly lighter than the page. Keyboard
  focus shows a 2 px blue outline everywhere. Sliders on normal cards use
  the accent colour, and new status colour tokens (success, warning,
  danger, info) are checked for contrast in both themes.
- **System theme** (#80): choose Light, Dark or System under Settings →
  General. System follows your device's light/dark setting and updates live
  when it changes. The sign-in page now has a theme toggle too. The header
  toggle still switches between light and dark. No database migration is
  needed: the API now also accepts `system` for `themeMode`.
- **Settings contrast** (#82): Settings labels and helper text are no longer
  dimmed, and status messages, warnings and status dots use the tested
  success/warning/danger colours. Light-mode status text is slightly darker
  so it stays readable on tinted panels too. The current Settings section is
  now marked with bold text and a leading bar as well as the highlight.
- **Widget colours** (#81, part 1): Pi-hole, UniFi, Stocks, Docker, Todo and
  the clock strip now use the theme's tested status colours, so they are
  readable in light mode as well as dark. The light-mode Stocks header uses
  the standard panel header. Long Docker states such as "restarting" no
  longer overlap the action buttons.
- **Media widget colours** (#81, part 2): Spotify, Sonos and Weather now use
  theme colours. Their album-art and sky views keep a deliberate dark media
  look in both themes, while browse lists and connection messages follow
  the active theme. The compact Sonos tile can now be opened from the
  keyboard, and its play/pause control is announced as Play or Pause.
- **Theme-aware placeholder colours** (#83): placeholder borders and
  backgrounds can now use colours that follow the theme ("Follows theme" in
  the colour picker). Existing white borders show in the theme's text colour,
  so they stay visible in light mode and look the same in dark mode. Stored
  colours are not changed. Dashboard imports now reject placeholder
  background colours that aren't a hex value or theme colour. **Downgrade
  note:** placeholders saved with a theme colour show the browser's default
  border colour on older versions; pick a hex colour again after
  downgrading.
- **Overlays in light mode** (#84): opening one dialog over another (such as
  the widget picker over the container dialog) now dims the page once instead
  of twice, and the dimming is lighter in light mode. The fullscreen month
  calendar is solid instead of see-through. Fullscreen Sonos keeps its dark
  player by design. The screensaver no longer shows a broken image: a photo
  appears only once it has loaded, and photos that fail are skipped.
- **Theme guard-rails** (#85): the Spotify and Sonos widget settings,
  ConnectionPicker, to-do priority badges, System Status dots and the
  dashboard import warning now use theme colours, so they stay readable in
  light mode. Status badges and notices across Settings use the
  contrast-tested status colours. Google and birthday calendar badges are now
  outlined instead of purple. A lint rule now rejects raw palette, white/black
  and hex colour classes outside the immersive Sonos and screensaver
  surfaces, and an end-to-end test checks text contrast on the dashboard,
  Settings and login pages in both themes.
- **Consistent widget states** (#66): every widget now shows loading, error,
  not-set-up and empty states the same way, with one icon size, wording
  style and button. Every error offers Retry, including Weather, To-do,
  UniFi, Docker and public Sonos, which had none. Errors are no longer hidden
  behind a loading message, and Pi-hole and UniFi no longer show a blank tile
  when they return no data. Spotify, Sonos and Docker link straight to
  Settings → Integrations when they are not connected.
- **Widget polish** (#67): Links hero tiles pick dark or light text from the
  background so every gradient and custom colour stays readable (white,
  yellow and the green, orange, sunset and ocean gradients failed before).
  Links that open a new tab now share one component with the same arrow and a
  screen-reader "opens in a new tab" cue, including the Links list (where the
  arrow was hover-only), the Links grid with labels hidden, and the UniFi
  console link, which had no accessible name. Markdown inline code renders as
  a chip without stray backticks, and Markdown colours follow the theme.
  Weather uses icons instead of emoji. The "Add in Settings" link in the
  Pi-hole picker now opens the Integrations tab.
- **Dashboards fit the screen** (#56): the grid now measures the space it
  has. Tiles shrink from 180 px to 140 px before the dashboard switches to its
  medium, small or stacked layout, so dashboards no longer scroll sideways on
  laptops and tablets. Layouts that already fit look the same. Edit mode
  shows all 12 columns at the viewing size, shrinking to fit before
  scrolling. A new **Layout** setting in the dashboard dialog keeps the old
  fixed 180 px canvas for wall displays ("Fixed canvas"). Migration 0039 adds
  the setting; existing dashboards default to "Fit to screen". Exports carry
  the setting, and older exports import as "Fit to screen".
- **Edit toolbar fits tablets** (#87): below 1280 px, Add Widget, Add
  Container and Apply to Smaller Sizes move into a "More edit actions" menu,
  so Cancel and Save stay on screen at 820 px. A long site title now
  truncates instead of pushing the buttons off the edge.
- **Phone polish** (#58): Photo Frame keeps a 4:3 frame in the stacked phone
  layout instead of collapsing to a thin line. On phones and tablets,
  Settings replaces its second ☰ button with a full-width switcher that
  names the current section (for example "Account · General"), so the app
  menu is the only hamburger.
- **Phone-friendly editing** (#57): at phone widths Edit Mode shows the
  containers as a list with Move up, Move down, Configure and Delete instead of
  the 12-column canvas. The order set here is saved as the phone layout, so
  phones can show containers in a different order from the desktop, whose
  layout is not changed.
- **Phone calendar month view** (#88): on phones the month view keeps the
  title, arrows and Close on one row with Today below, and days show coloured
  dots and a count instead of cramped event chips; the selected day's list
  has the details. Source labels now use readable text with a colour dot, so
  pale source colours stay legible in light mode.

## [3.3.0] - 2026-12-21

### Security

- **App Shortcut URLs** (#94): shortcuts can no longer use `javascript:`,
  `data:` or `vbscript:` URLs, whether created, edited or imported. Other
  schemes such as `smb://` still work.

- **Error logging and photo browsing** (#91):
  - OAuth token exchange, session lookup, and calendar sync failures now log
    only the error type and code. Raw messages, which can include provider
    responses or request URLs, are no longer logged.
  - The admin photo folder browser no longer opens sibling folders whose names
    start with the photos folder's name (for example `photos-private`).
  - Calendar description HTML stripping removes nested tags completely.
- **LAN boundary hardening** (#36, #37–#43) — HomeDash is designed for a trusted
  LAN. These changes add defence in depth for installs exposed beyond it, or for
  networks that are not fully trusted:
  - Data routes deny access by default. Calendar, weather and photo data is
    available anonymously only through rate-limited public routes for widgets
    an admin has placed on a public dashboard. Other users' private calendar
    events show as "Busy".
  - Widget types and per-widget config are validated on create, update, layout
    save and import; unknown config keys are dropped.
  - Production builds no longer ship or serve source maps.
  - Dashboard icons are fetched and cached by the server, so browsers no longer
    contact a third-party CDN. The CSP no longer allows inline scripts or
    third-party connections.
  - UniFi controller certificates are pinned on first use. If the certificate
    changes, the widget stops connecting until an admin chooses **Trust new
    certificate** in the widget settings.
  - Configuration is read only through the validated env schema, and all
    backend logs go through pino.

### Changed

- **Widgets load on demand** (#50): each widget type, the widget editor and
  the screensaver are now separate chunks, fetched only when a dashboard uses
  them. A tile shows a skeleton while its widget loads. If HomeDash was
  updated while a tab was open, a tile offers **Reload** instead of Retry. The
  initial dashboard download is about 179 KB gzip smaller.
- **Smaller dashboard bundle** (#49): the full Lucide icon set is no longer
  part of the dashboard code. It loads on demand, only when a Links icon uses
  a Lucide name or the icon picker opens. The dashboard chunk drops from
  1,143 KB to 427 KB (243 KB to 116 KB gzip).
- **One Links widget** (#70): Links List, Single Link and App Shortcuts are now
  one **Links** widget with three styles: an icon grid, a compact list, or one
  large hero tile with an optional subtitle and background. If its links can't
  load, it shows an error with Retry instead of looking empty.
  - **Upgrade note**: migration `0036` converts existing widgets automatically
    and keeps their links, order and icons. A vertical Links List becomes the
    list style; a horizontal one becomes the grid style with small icons. A
    Single Link becomes the hero style; one without a URL becomes an empty Links
    widget. Converted widgets stay visible on public dashboards. Importing an
    older export converts these widgets the same way. To go back to an earlier
    version with the old widgets, restore a backup taken before upgrading.

- **Spotify widget errors** (#72): if HomeDash can't check the Spotify
  connection, the widget now says so and offers Retry, instead of asking you to
  connect again. If playback fails, a banner offers Reconnect when Spotify has
  revoked the sign-in (new `SPOTIFY_REAUTH_REQUIRED` API error code), otherwise
  Retry. Devices that can't be controlled remotely say so.

- **Route guards declared up front** (#74): backend routes declare their
  sign-in, admin and CSRF checks as route hooks instead of calling them inside
  each handler, and a test now fails if a new route is missing them. Weather,
  geocode and asset upload routes moved to their own modules. No API or
  behaviour change.

- **Consistent time, size and duration formats** (#73): widgets and settings now
  share one set of formatters. Uptime shows two units everywhere (`2h 5m`,
  including Docker containers, and seconds under a minute). Relative times read
  `just now`, `5m ago`, `3h ago` or `2d ago` everywhere, including Calendar and
  System Status after 24 hours. Weather location search is one shared component
  in the Weather widget and screensaver settings.

- **API (breaking for direct API clients)**:
  - Removed `GET /api/public/calendar/sources` and
    `GET /api/public/calendar/events`. Use the widget-scoped routes instead.
  - `/api/weather`, `/api/geocode`, `/api/photos/*`, and `/api/system/info`
    now require a session. Runtime details on `/api/system/info` are shown to
    admins only.
  - Removed the unused icon-cache endpoints `GET /api/admin/icons`,
    `POST /api/admin/icons/refresh` and `GET /api/icons/:key`.
  - The bundled UI already uses the new routes.
- **Database**: migration `0035` adds the nullable
  `unifi_instances.cert_fingerprint` column. Existing UniFi widgets are pinned
  on their next successful connection.
- **Data directory**: dashboard icons are cached under
  `HOMEDASH_DATA_DIR/icon-cache/`.
- **New optional env var**: `PHOTOS_DIR` (default `/photos`) is now documented.
  The undocumented `APP_VERSION` override was removed: backups now record the
  real HomeDash version.
- **Iframe widget** (#33) — Most sites block embedding, so the Iframe widget
  now shows a card that opens the page in a new tab. It is hidden from the
  widget picker; existing Iframe widgets keep working. Use **Links** (hero style)
  for new links.
- **API**: `GET /api/user/preferences` adds `fallbackDashboardId`, the dashboard
  shown when no preference is set for the current device.
- **Stocks** (#47) — Removed the Show Sparklines and Reduce polling off-hours
  toggles, which had no effect. Stored values are kept.

### Removed

- **Legacy links table** (#104): the unused `links_list_items` table is
  dropped (migration 0038). Links have lived in Links widget shortcuts since
  #70.
  - **Upgrade note:** no action needed. Widgets in dashboard responses no
    longer include an empty `links` array, and new backups have no
    `linksListItems` section. Older backups and dashboard exports still
    restore and import; restoring a backup made before #70 now converts its
    Links List and Single Link widgets into Links widgets.
- **Sonos cloud mode** (#71): Sonos now always uses local control on your LAN,
  which was already the default. It needs no Sonos account or developer app,
  and supports more than cloud mode did (queue, library, radio and grouping).
  - **Upgrade note:** installs that were switched to cloud mode move to local
    mode automatically. The upgrade deletes the Sonos mode setting, the Sonos
    OAuth client ID and secret, and stored Sonos account tokens. Custom Sonos
    service labels are kept. HomeDash must be able to reach your speakers on
    the LAN.
  - The Sonos OAuth and mode endpoints are removed:
    `GET` / `PUT /api/sonos/config`, `GET /api/sonos/login`,
    `GET /api/sonos/callback`, `POST /api/sonos/disconnect`, and
    `GET` / `PUT /api/sonos/mode`.
    `GET /api/sonos/status` no longer returns a `mode` field.

- **Links List and Single Link widget types** (#70): replaced by the Links
  widget (see Changed). The API no longer accepts `links_list` or `single_link`
  when creating widgets or saving layouts, and the links endpoints are removed:
  `POST /api/admin/widgets/:widgetId/links`,
  `PUT /api/admin/widgets/:widgetId/links/reorder`, and
  `PUT` / `DELETE /api/admin/links/:linkId`. Manage links through the App
  Shortcuts API instead.

- **Spotify in-browser player** (#72): the "this dashboard" Spotify device and
  "Play here" button are gone. They depended on the Spotify Web Playback SDK,
  which the Content Security Policy always blocked, so they never worked. The
  widget controls your existing Spotify apps and speakers as before.
  `POST /api/spotify/token` is removed, so the browser no longer receives the
  Spotify access token, and new connections no longer request the `streaming`
  permission. Existing connections keep working.

### Fixed

- **Widgets show when they can't load** (#100): Photo Frame, Sonos, Pi-hole
  and Stocks now show an error with a Retry button instead of an endless
  spinner or a misleading message. Pi-hole waits for its settings before
  requesting stats, and Stocks no longer requests quotes when no tickers are
  set.
- **Dashboard export and import keep everything** (#94): exports now use
  format version 3 and include App Shortcuts and their groups, tablet and phone
  layouts, and widget connections. Import also keeps placeholder border size,
  title style and side-by-side layout. Connections that don't exist on the
  importing instance are skipped. Version 1 and 2 files still import.
- **Reliable tests and CI** (#76, #89, #92):
  - Backend test servers bind to loopback, so another local process can no
    longer receive their requests (the cause of intermittent failures).
  - Collections E2E fixtures use dates relative to today.
  - The Playwright CI job runs on a supported runner image.
- **Theme readability** (#77, #78):
  - Error and destructive text uses a dedicated text colour that is readable
    in both themes (Docker errors, delete actions, the mobile menu Logout).
    Destructive buttons in light mode use a darker red so their text passes
    contrast.
  - Spotify's "connect your account" message is visible in light mode.
  - Clock strip captions are larger and higher contrast.
  - A signed-in user's theme is cached in the browser, so the next load opens
    in that theme without a dark flash.
- **Widget correctness** (#30):
  - A widget that fails to render now shows a Retry card instead of breaking
    the whole dashboard, and route errors show a themed page (#86).
  - System Status checks send the correct request body and show an error with
    Retry when a check fails (#31).
  - Calendar moves to the new day at local midnight and when the tab regains
    focus (#34).
  - Photo Frame shows photos from URL-list sources and files whose names
    contain `%` or non-ASCII characters (#35).
  - Duplicating a dashboard copies its App Shortcuts, shortcut groups,
    breakpoint layouts and widget connections. Copied widgets are hidden from
    public dashboards until an admin shares them (#44).
  - Docker sorts all containers before applying the display limit; Weather and
    the screensaver accept a latitude or longitude of 0; the minute clock ticks
    on the minute (#45).
  - Signed-in users with no dashboard preference see the first dashboard that
    applies to their device, including a newly created first dashboard (#46).

## [3.2.18] - 2026-10-24

### Fixed

- **Calendar agenda layout and Today highlight** (#25) — Today now stands out with
  a larger date number and a "Today" label, marked `aria-current="date"`. Bin
  collections appear inside their matching day, and bins and events share one
  unboxed row style with an icon on a higher-contrast timeline. The timezone is
  shown once below the agenda.

### Security

- **Development dependency advisories** (#24) — Raised `@redocly/cli` to
  `^1.34.20` and pinned transitive `js-yaml` 4.x to 4.3.2, `undici` 6.x to
  6.29.0, and `undici` 7.x to 7.30.0. These packages were shipped in the
  image's `node_modules`, clearing GHSA-2883-xcg3-v3hh, GHSA-5p4m-2wfm-xmqj,
  GHSA-52cp-r559-cp3m, GHSA-rfgv-xxqx-mfg5, GHSA-3wwx-pv8p-q78v, and
  GHSA-w293-vg96-wgc3. Runtime behaviour is unchanged.

## [3.2.16] - 2026-10-11

### Changed

- **Unified Settings navigation** (#23) — The Settings tab strip is replaced
  by a grouped navigation rail (collapsible to icons, with a persisted
  preference) and a reusable second-level sub-navigation shared by
  Integrations, scaling from phone to desktop.

## [3.2.15] - 2026-10-10

### Added

- **Custom all-day calendar events and bin collection preset** (#21) —
  Administrators can add custom all-day events and configure household bin
  collection streams (weekly, fortnightly, or explicit dates with exceptions)
  in a confirmed household timezone. Collections appear in the Calendar agenda
  and fullscreen views with coloured bin icons and Today/Tomorrow labels.

### Fixed

- **Sonos prefers the active speaker group** (#17) — The Sonos widget and
  screensaver share one group-selection rule: explicit selections are kept,
  then playing, paused, and stable available groups are preferred, and
  unavailable groups are never auto-selected.
- **Deterministic Playwright E2E baseline** (#16) — Restored a
  self-starting production-mode Playwright suite with separate desktop and
  mobile coverage, and added it to the pull-request checks.

## [3.2.12] - 2026-09-24

### Fixed

- **Generated session-secret permissions on Synology** (#14) — HomeDash now
  explicitly reapplies mode `0600` immediately after creating the persistent
  production secret, preventing NAS ACL inheritance from leaving the file
  group- or world-accessible.

## [3.2.11] - 2026-09-24

### Fixed

- **Production restart loop when no session secret is configured** (#11) —
  HomeDash now creates a cryptographically random session secret once in the
  persistent data directory, stores it with `0600` permissions, and reuses it
  across container replacements. Explicit `HOMEDASH_SESSION_SECRET` and legacy
  `SESSION_SECRET` values remain authoritative, and conflicting values still
  fail startup without exposing either secret.

### Added

- **Per-widget public dashboard visibility** (#66) — administrators can expose
  supported integration widgets individually while all existing and newly
  created widgets remain hidden by default. Anonymous views use dedicated,
  rate-limited, read-only snapshots for Pi-hole, UniFi, Sonos, stocks, and app
  shortcuts.

### Fixed

- **Public-visibility migration preserves widget configuration** (#209) —
  SQLite foreign keys are now disabled before Drizzle starts its migration
  transaction, preventing table rebuilds from cascading into shortcuts, links,
  and widget-connection rows. Foreign-key enforcement is restored and checked
  before startup continues.
- **Legacy Docker socket connections survive upgrades** (#208) — persisted
  absolute paths such as `/var/run/docker.sock` are normalized once at startup
  to `unix:///var/run/docker.sock`, preserving connection IDs and widget links.
  New connection input remains strict and still requires an explicit scheme.
- **Remote Docker hosts never worked** — three independent defects, each sufficient on its own to break every non-local connection (#181):
  - the Engine API version was hard-coded to `/v1.43/`, which modern daemons reject outright (`MinAPIVersion` 1.44+);
  - `parseDockerUrl()` silently coerced _any_ input to a socket path, so `tcp://host:2375` was read as a local file;
  - every failure path fell back to `unix:///var/run/docker.sock`, so a broken remote connection showed the local machine's containers as if it had worked.
- **Docker widget errors are now distinguishable** — "no connection configured", "invalid endpoint", "host unreachable", "SSH auth failed", "host key not verified" and "incompatible API version" each render differently, because each is fixed somewhere different. A widget in any error state shows no containers rather than falling back.

### Added

- **`ssh://` Docker endpoints** — connect to a daemon that is not exposed on the network, via `docker system dial-stdio`. Strict host-key checking, `BatchMode`, no agent/X11 forwarding, and a refusal to use a group- or world-readable key. New optional env vars `HOMEDASH_SSH_KEY_PATH`, `HOMEDASH_SSH_KNOWN_HOSTS_PATH`, `HOMEDASH_SSH_STRICT_HOST_KEY_CHECKING`.
- **Engine API version negotiation** — the daemon's advertised range is read once per endpoint and cached, then clamped into a supported version instead of assuming one.
- **Endpoint format guidance** — the connection form states all four accepted forms and the default port applied when omitted (`tcp`→2375, `https`→2376, `ssh`→22), before any input.

### Security

- Public dashboard bootstrap now removes hidden, unsupported, and private
  widgets before sending layout data. Public widget requests use structural
  dashboard authorization, allowlisted payloads, bounded single-flight caching,
  and a uniform not-found response; anonymous controls remain prohibited.
- **`GET /api/docker/containers` required no authentication** (#189). It also accepted a caller-supplied `?url=`, which made it an unauthenticated SSRF probe with a JSON parser attached. The route now requires a session and resolves the endpoint server-side from the widget's linked connection; no caller can influence the address.
- **`POST /api/docker/ping` has been deleted.** Unauthenticated, it was a port scanner: supply any `tcp://` address and read the 200/502. The admin connection-test route already did the same job correctly.
- Admin connection-test routes now validate the endpoint grammar and reject link-local and unspecified addresses before dialling.

### Breaking

- **`POST /api/docker/ping` is gone.** Use `POST /api/admin/connections/docker/test` (admin, CSRF-protected). Nothing in the HomeDash UI still calls the old route.
- **Stored endpoints that do not match one of the four accepted forms now fail closed.** Previously `http://host:2375` or a bare `host:2375` appeared to work — while actually showing the local daemon. Re-enter such a connection with an explicit `unix://`, `tcp://`, `https://` or `ssh://` scheme. `unix:///var/run/docker.sock` connections are unaffected.
- **Container actions now target the displayed host.** Start/stop/restart previously fell back to the local daemon, so a "restart" in a widget pointed at a remote host could restart a _local_ container of the same id. Actions now go to the same endpoint the listing came from.
- **The `dockerUrl` widget-config field has been removed.** Existing widgets carrying one are migrated into a real connection automatically on first startup after upgrade — idempotent, no operator action, no schema change. The field is no longer accepted from clients.

## [3.0.4] - 2026-06-28

### Fixed

- **Sonos Library: SMB folder drill-down in Docker** — CIFS folder URIs (`x-file-cifs://`) now normalized to `S://` ObjectIDs for ContentDirectory queries; container detection uses audio file extension check instead of URI-prefix heuristic (#175)

## [3.0.3] - 2026-06-28

### Fixed

- **Sonos Library: SMB share folders not browsable** — sub-folders were misclassified as tracks due to node-sonos `dropIDNamespace()` mangling `S://` ObjectIDs and the container detection only recognizing `x-rincon-playlist:` URIs (#175)

## [3.0.2] - 2026-06-28

### Fixed

- **First-run admin race condition** — concurrent requests to `/api/first-run/admin` can no longer create duplicate admin accounts; unique constraint violations now return 409 (#164)
- **User-create race → 500** — `POST /api/admin/users` catches `SQLITE_CONSTRAINT_UNIQUE` and returns 409 Conflict instead of unhandled 500 (#165)
- **Render-phase setState** — `useIdleDetection` no longer calls `setIsIdle` during render; moved to a `useEffect` (#166)
- **Timer leak in useSonosModifyGroup** — delayed query invalidation is now cleared on unmount (#167)
- **OAuth admin-delete permission** — admins can now delete any user's OAuth account via the admin endpoint (#169)

### Added

- `isUniqueConstraintError()` utility in `lib/errors.ts` for reusable SQLite constraint handling
- Unit tests for `useIdleDetection` timer cleanup and state transitions (#170)

## [3.0.1] - 2026-06-28

### Improved

- **Button tactile feedback** — all buttons now scale down on press (`active:scale-0.97`) for responsive feel (#142)
- **Targeted transitions** — replaced 12 `transition-all` usages with specific property lists; eliminates jank on rapid interactions (#143)
- **Reduced motion support** — marquee, equalizer bars, and aurora animations respect `prefers-reduced-motion` (#144)
- **Dynamic font loading** — only the selected body/title font is loaded on demand; removed ~180KB from initial bundle (#145)
- **Widget theme tokens** — replaced fragile `!important` CSS selector hacks with semantic `.widget-dark-panel` classes and CSS custom properties (#146)
- **Card corner radius** — normalized all `rounded-[10px]` to `rounded-lg` token for consistency (#147)
- **Marquee pacing** — animation duration now scales with text length (6–20s) instead of fixed 12s (#148)
- **Touch hover guard** — new `can-hover:` Tailwind variant prevents ghost hover states on touch devices (#149)
- **Widget loading skeletons** — new `WidgetSkeleton` component with stat/media/list variants; Spotify + Docker use content-shaped placeholders (#150)
- **Sheet/overlay animations** — Sheet duration reduced from 500ms to 250ms ease-out; FullScreenSonos gets fade+zoom entry (#151)
- **Spacing scale** — DashboardSkeleton gap normalized to 4/8 base scale (#152)
- **Header animation easing** — ambient gradients use linear timing for smoother constant drift (#153)
- **Focus ring consistency** — all custom inputs standardized to `focus-visible:ring-ring` (#154)
- **Slider thumb feedback** — press state with `active:scale-90` (#155)
- **Empty state hierarchy** — enlarged icon and bumped typography for confident focal point (#156)

### Added

- **Copilot skills** — design-taste, emil-design-eng, review-animations, and code-review-standard skill definitions

## [3.0.0] - 2026-06-28

### Added

- **Sonos library queue actions** — Add to Queue / Replace Queue at folder level for albums, artists, playlists, and genres (#111)
- **Genres sub-tab** — Library tab now includes a genres browser with grid navigation (#96)

### Breaking

- Major version bump for new Sonos library/queue API endpoints

## [2.8.2] - 2026-06-28

### Fixed

- **Stereo pair phantom rooms** — multi-member groups with invisible partners no longer filtered out; coordinator extracted from group ID (#101, #81)
- **Volume slider targets coordinator** — group volume changes apply to the correct player (#99)
- **Now playing marquee** — overflow detection + conditional animation; respects pause state (#110)
- **Room card spacing** — visual separation between speaker groups with rounded cards
- **Active group indicator** — pill badge shows selected group name above album art

## [2.8.1] - 2026-06-28

### Added

- **Route-level code splitting** — React.lazy for all pages; DashboardPage 138KB, SettingsPage 159KB (#132)
- **Adaptive Spotify polling** — 5s playing/visible, 30s paused, disabled when hidden (#86)
- **Pi-hole polling reduction** — 60s interval when tab is hidden (#87)
- **UniFi polling reduction** — 120s interval when tab is hidden (#88)
- **Pi-hole compact layout** — composable sections (controls/system/queries) with configurable layout (#126)

## [2.8.0] - 2026-06-28

### Added

- **Bundled web fonts** — Inter, Roboto, Fira Sans, Fira Code, JetBrains Mono, Poppins, Outfit, Space Grotesk, DM Sans available without network dependency
- **Site-wide body font** — new bodyFont setting applies to entire document
- **13 font choices** — expanded from 7 system stacks to 13 options including monospace and serif

### Fixed

- **Settings save failure** — bodyFont field added to Zod validation schema
- **SF Pro font mapping** — sf-pro key was missing from FONT_STACKS
- **General tab consolidation** — 4 cards → 2 (Account + Dashboard Preferences)

## [2.7.1] - 2026-05-25

### Fixed

- **SSRF hardening** — Sonos art proxy now follows redirects manually with per-hop URL validation; blocks loopback, 0.0.0.0/8, link-local, and IPv6 unspecified addresses (#131)
- **Admin reset script in Docker** — `reset-admin.ts` is now bundled into the container image; run via `docker exec` to reset admin credentials (#133)
- **Backend typecheck** — resolved undici type mismatch in unifi-service (#130)

### Removed

- 8 unused dependencies: next-themes, @fortawesome/\* (3), @vitest/coverage-v8, @radix-ui/react-tooltip, @fastify/csrf-protection, @types/sharp (#128)
- 6 dead code files: MiniCalendarView, DayDetailPanel, EventCard, progress-bar, status-dot, tooltip (#129)

## [2.7.0] - 2026-05-25

### Added

- **Calendar sync button** — sync icon in calendar widget toolbar triggers manual sync with spinning feedback (#105)
- **Last sync indicator** — "Synced Xm ago" label in calendar widget toolbar shows when data was last refreshed (#105)

### Fixed

- **Full-screen calendar shows all events** — no longer limited by widget's daysAhead/sourceIds/maxEvents filters; fetches full month independently (#123)
- **Full-screen calendar respects private events** — honours the showPrivateEvents widget config
- **Calendar sync lookback** — extended from 7 days to 2 months back, so full-screen month view has historical data
- **Fixed 180×180 grid cells** — cells never resize on desktop; container width is dynamic based on layout content (#124)
- **Horizontal scrollbar** — eliminated page-level scrollbar; grid left-aligns with overflow clipped, scrollbar only appears when viewport is narrower than actual content
- **Background image fills viewport** — background moved to full-width wrapper so it covers the entire screen regardless of grid width

### Changed

- **Calendar widget toolbar** — moved expand/sync actions from header injection to inline toolbar (consistent with other widgets)
- **Grid layout engine** — replaced WidthProvider with fixed-width Responsive component for precise 180px cell sizing

## [2.5.0] - 2026-05-19

### Added

- **Aurora Australis header animation** — new header style option with red/magenta/violet flowing gradient, twinkling stars overlay, and glass-effect variant (#106)
- **Aurora Australis widget background** — new placeholder background style with animated southern lights gradient and blur (#106)
- **Background polling fix** — tabs in the background no longer poll the server, reducing unnecessary network requests (#85)

### Changed

- **Header style options** — existing "Aurora" renamed to "Aurora Borealis" for clarity; new "Aurora Australis" added alongside it
- **Theme toggle** — reverted from dropdown ThemePicker back to simple Light/Dark icon toggle (aurora global theme removed as indistinguishable from dark mode)

### Removed

- **Aurora global theme mode** — removed the "Aurora" option from the Light/Dark/Aurora theme picker; aurora effects remain available as header and widget background styles

### Changed

- **GitHub Actions** — upgraded all workflow actions to Node.js 24-compatible versions (checkout v6, buildx v4, login v4, metadata v6, build-push v7, setup-node v6) (#116)
- **pnpm** — upgraded package manager from 8.15.9 to 11.1.3 with corepack activation (#117)
- **Node.js** — minimum engine requirement bumped to >=22.13.0 (required by pnpm 11)
- **Dockerfiles** — both root and deploy Dockerfiles updated to Node 22 with explicit `corepack prepare pnpm@11.1.3`
- **pnpm-workspace.yaml** — migrated to `allowBuilds` map (pnpm 11 build approval mechanism) (#119)

### Fixed

- TS4111 bracket-notation errors in backend integration tests (backup, restore, restorePreview) (#95)
- Docker build failure from incorrect `onlyBuiltDependencies` config — corrected to `allowBuilds` (#119)

### Removed

- `.npmrc` — replaced by `allowBuilds` in pnpm-workspace.yaml (pnpm 11 mechanism)

## [2.4.0] - 2026-05-19

### Added

- **Single-Link widget** — new widget type: prominent clickable tile with icon, label, optional subtitle, and configurable background colour/gradient (#108)
- **Pi-hole composable sections** — independently toggle Controls, System Stats, and Query Stats panels with new `sections` config (#113)
- **Pi-hole stats layout** — choose Auto (responsive), Side by Side, or Stacked arrangement for panels
- **Grid overlay** — visual grid lines shown in edit mode for easier widget placement
- **Responsive icon scaling** — SingleLink icon scales to 60% of widget height; Shortcuts single-icon scales by size setting (S:35%, M:45%, L:55%)
- Backend validation schema for Single-Link widget (HTTP/HTTPS-only URLs)

### Changed

- **Shortcuts widget** — icons wrap via flexbox instead of shrinking; overflow uses hidden scrollbar (`scrollbar-hide`) instead of visible scrollbar (#112, #107)
- **All widgets** — explicit `minW: 1, minH: 1` for full user control over sizing (#114)
- **UniFi & App Shortcuts** — content vertically and horizontally centered in grid cells
- **Pi-hole controls** — always rendered inline as panel card, never injected into placeholder header bar
- **Single-Link & Shortcuts** — hover effects: icon scale-up on hover, brightness boost on SingleLink tiles

### Fixed

- Dashboard background disappearing on scroll in edit mode (`backgroundAttachment: fixed`)
- Pi-hole header bar appearing even when title disabled (removed header action injection entirely)
- Legacy Pi-hole `showBlocklistCount: false` config now correctly hides Blocklist row

## [2.3.2] - 2026-05-11

### Fixed

- Docker build failure: incorrect `env` import in sonos-local-service (`getEnv()` is the correct export)

## [2.3.1] - 2026-05-11

### Added

- Sonos diagnostics endpoint (`GET /api/sonos/diagnostics`) for troubleshooting library/favorites on Docker/NAS deployments
- `LOG_LEVEL`-gated Sonos logging helpers (`sonosDebug`, `sonosWarn`, `sonosError`) — set `LOG_LEVEL=debug` in docker-compose to enable verbose logging

### Fixed

- Sonos favorites endpoint returning 500 when result shape is unexpected (added try/catch with graceful fallback)
- Empty library results now logged as warnings for easier debugging
- About page showing empty changelog in Docker builds (`.dockerignore` excluded `CHANGELOG.md`)
- About page showing "unknown" commit link in Docker builds (git SHA now passed as build arg)

## [2.2.0] - 2026-05-11

### Added

- **Sonos Phase 2 — Service Discovery & Speaker Details**
  - Multi-account Spotify detection with `sn=` serial number tracking
  - Account label management in Settings (assign friendly names like "Dad's Spotify")
  - Enhanced speaker discovery: model name, software version, serial number, hardware version
  - Stereo pair detection with L/R indicators and partner linking
  - Provider badges show account labels across Now Playing, fullscreen, and favorites
  - 21 new unit tests for service detection, account labels, and speaker discovery

- **Sonos Phase 2 — Browse Panel Redesign**
  - Dynamic service selector replacing hardcoded tabs (Spotify, Library, non-browsable services)
  - Library sub-tabs: Folders (default), Artists, Albums, Tracks, Playlists
  - Compact responsive tile grid (3→6 columns) for large libraries (2.5k+ artists, 17k+ tracks)
  - Infinite scroll with IntersectionObserver (50 items/batch)
  - Library search with debounced input

- **Sonos Phase 2 — Queue Management & Library Navigation**
  - PlayActionMenu with 4 queue actions: Play Now, Play Next, Add to End, Replace Queue
  - ObjectID-based library drill-down (Artists → Albums → Tracks, Folders → Subfolders → Files)
  - Breadcrumb navigation for drill-down with back/root navigation
  - Play Next via SOAP AddURIToQueue with EnqueueAsNext
  - `GET /api/sonos/library/browse?objectId=` — ContentDirectory drill-down
  - `GET /api/sonos/library/:type/search?q=` — per-category library search
  - `POST /api/sonos/groups/:groupId/queue/next` — play next API

### Fixed

- Library drill-down using ObjectID-based browsing instead of separator-based paths (fixes nested folder/artist navigation)
- Container vs track detection uses URI prefix instead of artist field presence
- Double scrollbar in Library panel (nested overflow containers)
- Scroll position reset on infinite scroll load (keepPreviousData)
- All Sonos panels now use site-consistent hidden scrollbars

## [2.1.0] - 2026-05-11

### Added

- About tab in Settings showing build info, server details, and changelog
- Build-time metadata injection (version, commit SHA, build date)
- Backend `/api/system/info` endpoint (Node version, uptime, environment)
- Quick-access About link in user dropdown menu
- Version badge in footer linking to About tab
- Inline changelog rendered from CHANGELOG.md at build time

## [2.0.1] - 2026-05-10

### Added

- Sonos tiered adaptive polling (60-70% fewer API calls)
- Radix Slider for touch-friendly volume and progress controls
- Music service detection with themed accent colours (Spotify, Apple Music, YouTube Music, etc.)
- Album art backend proxy with LRU cache
- Fullscreen Sonos player with gesture support
- Refresh buttons on Rooms and Favourites tabs
- Screensaver-aware polling (pauses when screensaver is active)

### Fixed

- Infinite re-render loop on fullscreen toggle
- Marquee text overlapping player controls
- YouTube Music accent colour detection
- Favourites missing album art images
- Service detection for edge-case provider names

## [2.0.0] - 2026-04-28

### Added

- Group-based RBAC (Administrators, Users, Viewers)
- App Shortcuts widget
- Pi-hole DNS Controls widget
- UniFi Network widget
- Stocks market data widget
- Sonos Cloud Control widget
- Docker container management widget
- Photo slideshow widget
- Calendar widget with Microsoft/Google integration
- Backup & Restore system
- Scheduled Jobs framework
- Connected Accounts (OAuth) management
- Screensaver mode with clock and now-playing overlay

### Changed

- Complete frontend redesign with shadcn/ui component library
- Migrated from REST polling to adaptive polling patterns
- Settings reorganised into tabbed layout

## [1.0.0] - 2026-03-15

### Added

- Initial release
- Dashboard grid layout with drag-and-drop
- User authentication with session management
- Admin panel for dashboard and widget management
- Theme switching (light/dark)
- Multi-dashboard support
