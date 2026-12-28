# Getting Started

The production frontend targets Safari 14.1 or newer, Chrome 87+, Edge 88+
and Firefox 78+. Safari 14.0 is no longer a build target.

## Prerequisites

- **Node.js** 24 LTS
- **pnpm** (package manager)

## Local Development

```bash
# Clone the repository
git clone https://github.com/streetratz/HomeDash.git
cd HomeDash

# Install dependencies
pnpm install

# Start backend + frontend in watch mode
pnpm dev
```

The app will be available at **http://localhost:5173** (frontend dev server proxies API calls to the backend on port 3000).

On first launch, you'll be prompted to create an admin account.

### Useful Commands

```bash
pnpm dev          # Start both backend + frontend in watch mode
pnpm test         # Run all tests (Vitest)
pnpm --filter frontend test:e2e # Run Playwright against a clean production-mode instance
pnpm lint         # ESLint with zero-warning policy
pnpm typecheck    # TypeScript type checking (both workspaces)
pnpm format       # Prettier formatting
```

The Playwright command rebuilds the frontend, starts the backend on
`http://127.0.0.1:3000` with isolated data under `frontend/.e2e`, completes
first-run setup once, and runs the authenticated desktop and intentional mobile
suites. No separately running HomeDash instance is required. To target a fresh,
disposable server managed outside Playwright instead, set
`PLAYWRIGHT_BASE_URL` to its origin.

When the Playwright check fails on a pull request, CI uploads the HTML report
and the failing tests' traces and screenshots as the `playwright-report`
artifact for seven days. They come from the throwaway CI server, not from a
real install.

## Custom events in Calendar

An administrator opens **Settings → Integrations → Calendars** and clicks
**Custom Events** (beside **Add Birthdays**; the button is admin-only). This
opens a compact manager for local one-off and recurring events — bin days,
chores, reminders — shown in the existing Calendar widget. It is not a new
widget or calendar provider. No additional environment variable, dependency or
service is required, and no council lookup, cloud call or external icon request
is made; events work entirely offline.

- Confirm the named household timezone. Each event has its own **title**,
  **icon** (chosen from a bundled offline set — no external icons), **colour**
  (shared colour picker), and enabled state.
- New events default to a single all-day date (**Repeat Off**). Switch **Repeat**
  to Weekly, Fortnightly, or Custom **every N weeks** (1–52) on a Monday-first
  weekday subset. A new repeat starts at its first date and never generates
  earlier dates; an optional inclusive end date bounds it (Never or a date).
- The optional **bin preset** is an additive shortcut: enter a normal Recycling
  date and matching weekday, preview, then append red weekly General waste,
  yellow fortnightly Recycling and alternate-week green Garden as three
  independent, individually editable events. It never replaces or deletes your
  other events.
- Advanced single-occurrence controls let you reversibly skip a scheduled date,
  move it to an actual date, or add an extra — distinct from editing the series
  title/icon/colour/rule. Preview checks the whole exception set; moves do not
  shift later cycles. Optional explicit date lists generate only entered dates.
- One editor is expanded at a time. Preview, resolve any blockers, then **Save
  events**. Select events in an existing Calendar widget; new events are not
  selected or published automatically. A separate public subset must be chosen
  for an intentionally public Calendar on the designated public dashboard.

The Calendar agenda shows the full weekday/date, household Today/Tomorrow, and
every due event's coloured icon **and visible name**; colour is not the sole
identifier. Expand Calendar for complete month/day details. Household dates
remain the same for visitors in other timezones; provider events retain their
existing timezone behavior. Names and dates wrap on narrow screens.

Safety limits reject rather than truncate: 32 streams; 2,048 explicit dates per
stream; 512 exceptions per regular stream; 8,192 explicit dates plus exceptions
per household; Gregorian dates 1900–2199; request windows up to 731 days;
Calendar days-ahead 1–90; administrator request bodies up to 2 MiB.

## Docker Deployment

### Build and Run

```bash
docker build -t homedash .
docker run -d \
  --name homedash \
  -p 3000:3000 \
  -v homedash-data:/app/data \
  homedash
```

The app will be available at **http://your-server:3000**.

### Docker Compose

```yaml
services:
  homedash:
    build: .
    ports:
      - '3000:3000'
    volumes:
      - homedash-data:/app/data
    environment:
      # Optional override; HomeDash otherwise generates a persistent secret in /app/data.
      # - HOMEDASH_SESSION_SECRET=${HOMEDASH_SESSION_SECRET}
    restart: unless-stopped

volumes:
  homedash-data:
```

## Environment Variables

| Variable                  | Default        | Description                                               |
| ------------------------- | -------------- | --------------------------------------------------------- |
| `HOST`                    | `0.0.0.0`      | Listen address                                            |
| `PORT`                    | `3000`         | Listen port                                               |
| `HOMEDASH_DATA_DIR`       | `./data`       | Directory for SQLite database and uploaded files          |
| `HOMEDASH_SESSION_SECRET` | generated once | Optional session signing and credential-encryption secret |
| `ALLOWED_ORIGINS`         | _(empty)_      | Comma-separated CORS allowlist; empty = same-origin only  |
| `TRUST_PROXY`             | _(unset)_      | Set when running behind a reverse proxy                   |
| `LOG_LEVEL`               | `info`         | Log verbosity: `debug`, `info`, `warn`, `error`           |
| `PHOTOS_DIR`              | `/photos`      | Folder admins can browse for local photo sources          |

When neither supported variable is set in production, HomeDash generates a random
256-bit secret at `$HOMEDASH_DATA_DIR/.homedash-session-secret`, restricts the file to
the container user, and reuses it across restarts. Keep the data volume persistent and
include this file in host-level volume backups.

To manage the secret outside the data volume instead, generate it once and retain it
across upgrades:

```bash
openssl rand -hex 32
```

Existing installations that use `SESSION_SECRET` remain supported. Do not change the
value when renaming it to `HOMEDASH_SESSION_SECRET`: encrypted integration credentials
are derived from this secret and cannot be decrypted with a different value. If both
variables are set, their values must match or HomeDash refuses to start.

When upgrading from a release where no session-secret variable was configured,
HomeDash creates the persistent generated-secret file automatically. Existing
credentials encrypted with a different historical effective secret may need to be
reconnected. Do not later add or change an environment secret without first accounting
for those encrypted integrations. Development and test processes generate an
ephemeral secret when neither variable is present.

### SSH (Docker over `ssh://`)

Only needed if you add a Docker connection with an `ssh://` URL. HomeDash reaches
those daemons by running `ssh <host> docker system dial-stdio`, so the host must
already accept the key non-interactively and the user must be able to reach the
Docker socket there.

| Variable                                | Default                              | Description                                                                                                                                                                                                                                     |
| --------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HOMEDASH_SSH_KEY_PATH`                 | `$HOMEDASH_DATA_DIR/ssh/id_ed25519`  | Private key used for Docker SSH connections. Must be `0600` (or stricter) and owned by the server user, or the connection is refused.                                                                                                           |
| `HOMEDASH_SSH_KNOWN_HOSTS_PATH`         | `$HOMEDASH_DATA_DIR/ssh/known_hosts` | Known-hosts file used to verify the remote host key.                                                                                                                                                                                            |
| `HOMEDASH_SSH_STRICT_HOST_KEY_CHECKING` | `true`                               | Host-key verification. Set to `false` or `0` to disable. **Disabling it means the daemon you reach is not necessarily the daemon you configured** — only do this on a trusted network, and prefer adding the host key to `known_hosts` instead. |

The `ssh/` directory is created inside `HOMEDASH_DATA_DIR` at startup with mode
`0700`. Mount it as a volume so keys survive container restarts:

```bash
ssh-keyscan dockerhost >> ./data/ssh/known_hosts
cp ~/.ssh/id_ed25519 ./data/ssh/id_ed25519 && chmod 600 ./data/ssh/id_ed25519
```

The official images ship `openssh-client`. If you build your own, `ssh` must be
on `PATH` or `ssh://` endpoints fail with a configuration error.

### Integration Credentials

Spotify OAuth, Docker hosts and Pi-hole API keys are configured through **Settings → Integrations**. Docker over `ssh://` uses the `HOMEDASH_SSH_*` paths above. Microsoft requires an app registration as described below.

### Package registries

GitHub and container builds default to public npm. Keep developer registry
overrides in your user-level npm configuration, not in the repository.
For an image build, use the `NPM_REGISTRY` build argument; for the local
upgrade check, set the `NPM_REGISTRY` environment variable. Use a registry
URL without embedded credentials. These settings are not needed at runtime.
Review lockfile changes before committing: registry packages should use
integrity hashes rather than machine-specific archive URLs.

### Microsoft Calendar and To Do (Entra ID / Azure AD)

HomeDash sign-in stays local. After signing in, an administrator links a **personal Microsoft account** with an Outlook mailbox and access to To Do. One delegated connection serves selected Outlook calendars and Microsoft To Do. Work and school accounts cannot sign in or renew access through this integration.

#### Register once per deployment

1. Open the [Microsoft Entra admin center](https://entra.microsoft.com/). Use the directory switcher to select a directory where you can register applications. The directory owns the app; it does not have to own the Outlook.com account you will connect. If you have only a personal mailbox and no directory, obtain access to an Entra tenant first. If registration is disabled, ask its administrator to register the app or assign the Application Developer role. Do not use an unrelated employer's tenant.
2. Go to **Entra ID → App registrations → New registration** (not Enterprise applications). Name it **HomeDash** and select **Personal accounts only** under **Supported account types**. Leave **Redirect URI** and **Service management reference** blank. Select **Register**. HomeDash uses Microsoft's `/consumers` endpoint for sign-in and renewal.
3. Under **Authentication → Advanced settings** (or **Authentication → Settings**), turn **Allow public client flows** on and save. “Public client” means the app does not authenticate with a secret. It does **not** make your dashboard public. Do not enable implicit grants, add a web redirect, create a secret or open an inbound port.
4. Open **API permissions → Add a permission → Microsoft Graph → Delegated permissions**. Select the permissions in the table below. If `User.Read` is already listed under **Configured permissions**, keep it and add only the other six.

   | Delegated permission | Purpose |
   | --- | --- |
   | `User.Read` | Identify the signed-in Graph account and match it on reconnect. |
   | `Calendars.ReadWrite` | Read calendars and create, edit or delete appointments. |
   | `Tasks.ReadWrite` | Read lists and create, edit, complete or delete tasks. |
   | `offline_access` | Renew access when the short-lived token expires. |
   | `openid` | Sign in with a personal Microsoft account. |
   | `profile` | Request basic profile details. |
   | `email` | Request the email address, not access to read mail. |

   Select **Add permissions**. Under **Configured permissions**, confirm that **Microsoft Graph (7)** lists all seven as **Delegated**, not **Application**. The personal account owner consents at sign-in.

5. In **Overview**, copy **Application (client) ID**, not Object ID, Directory (tenant) ID or a secret value. Keep actual identifiers and account details in local deployment settings, not in Git or issue screenshots.

#### Configure and connect

Set the following on the **backend** process or container, substituting the ID locally:

```dotenv
MICROSOFT_CLIENT_ID=<application-client-id>
```

Recreate the container with its existing data volume or restart the process with the new environment. The device flow does not use `MICROSOFT_CLIENT_SECRET` or `MICROSOFT_REDIRECT_URI`. If migrating a redirect-based account, keep the original app and credentials until you have reconnected it. Persist the data directory and keep the session secret stable: it protects stored tokens. No tenant ID or frontend build variable is needed.

1. Sign in as a HomeDash admin. Open **Settings → Integrations → Accounts → Connect Microsoft** (also available under **Todo**). For an existing account choose **Reconnect**, not **Disconnect**. Use the same Microsoft account to preserve calendar, task list and widget links.
2. Keep the dialog open. Select **Open Microsoft in a new tab** or visit the exact address shown beside the code on another device. Personal accounts may use [www.microsoft.com/link](https://www.microsoft.com/link). A different Microsoft sign-in page can reject a valid code. Enter the new code and check the app name, account and permissions before accepting. A personal account may require a second sign-in. Enter passwords and MFA only on Microsoft's site. Never send anyone the code or paste a token into HomeDash.
3. Return to the dialog. HomeDash polls until approved, cancelled or expired. A new attempt replaces the previous code in that session. Restarting the server also discards pending attempts. If you declined or the code expired, start again.
4. Under **Integrations → Calendars → Choose Microsoft calendars**, check the calendars to sync, edit each **HomeDash name**, and select **Save calendars**. This never renames calendars in Outlook. The default calendar starts selected. Unchecking stops sync and hides cached events everywhere in HomeDash; rechecking restores existing widget links. Reopen the picker to discover new calendars.
5. Newly enabled calendars sync when you save. If an import fails, use **Sync** on that source to retry. Edit each Calendar widget and select the desired sources under **Microsoft**. New calendars are not automatically shared with dashboards.
6. For a dedicated birthday calendar, select the cake button beside its name and save the widget. All events from that source get a cake icon in that widget only. Local birthday calendars already use it. Expand **Household collections** below the sources to change stream selection or public sharing.
7. Under **Integrations → Todo**, choose **Sync now** to import lists immediately, then select lists in the Todo widget. On first startup or upgrade, HomeDash adds **Microsoft To Do Sync** under **Scheduled Jobs**. It runs every five minutes by default. Change the schedule or disable it there; manual sync remains available.
8. To check renewal, sync again after the initial access token expires without signing in again. To stop access, disconnect in HomeDash and revoke the app's consent in the Microsoft account or organization's app portal. Disconnect unlinks sources and lists; it is not a token renewal action.

**Calendar display:** Expand **Display options** for the agenda range, event limit, locations and private events. Existing Compact widgets still hide locations. Use **Save** in the widget editor, or **Apply to Draft** and then **Save** in the layout toolbar.

**Upgrade:** Previously connected Microsoft work or school accounts stop syncing Calendar and To Do at the next token renewal. Reconnecting cannot restore these accounts. Disconnect them under **Settings → Integrations → Accounts**. For a personal account, use **Reconnect** instead to keep widget links.

Migration 0040 records the consent and sign-in method. Migration 0041 adds a nullable Microsoft calendar ID and a unique account/calendar index. Existing personal sources with no ID continue syncing the default calendar. Their local names, colors and widget references are preserved.

**Calendar:** In the agenda or month view, use **+** to add an event to a writable Microsoft calendar. Times use the browser time zone and all-day end dates are inclusive. **Today** follows the household date when collections are active, otherwise the browser date. Open an appointment to edit or delete it in Outlook through HomeDash. Changes to a recurring event affect only that occurrence. Manage meetings with attendees and whole series in Outlook. If Outlook changed while you were editing, reload the event before retrying.

**To Do:** On a Microsoft list, adding, editing, completing or deleting a task changes Microsoft To Do, not just the dashboard. Confirm deletion only if you want the task removed in Microsoft too. A failed sync retains the last complete list. Check **Accounts** if sign-in needs renewal. Local lists do not use Microsoft.

#### Troubleshooting and privacy

- **Not configured:** verify that the running backend received the client ID. **Invalid client / secret required:** verify the Application ID and public client toggle. **Account not supported:** verify that personal accounts are allowed and that you selected the intended account.
- **Wrong account:** if Microsoft offers two identities for the same address, select **Personal account**, not **Work or school account**. For stale or read-only consent, use **Reconnect** with the original personal account.
- The backend needs outbound HTTPS to `login.microsoftonline.com` and `graph.microsoft.com`; the sign-in browser needs Microsoft login access. Microsoft does not call HomeDash. Plain HTTP works without a redirect but does not encrypt your LAN session or displayed code. Prefer HTTPS on shared networks.
- Account labels, tasks and calendar data can be private. Review dashboard visibility before sharing. Keep backups, logs, codes and screenshots private. Do not commit local environment files.

Microsoft references: [registration](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app), [device authorization](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-device-code), [Graph permissions](https://learn.microsoft.com/en-us/graph/permissions-reference).

## Public Dashboard Visibility

An administrator can select separate public dashboards for web and mobile
visitors. Self-contained widgets such as clocks, weather, calendars, links,
notes, iframes, and photo frames appear with that dashboard.

Integration widgets are **hidden by default**. Open the tile's settings (the
gear on the tile, **Settings → Widgets**, or dashboard edit mode) and choose the
widget's **Public dashboard visibility**:

- **Hidden** — anonymous visitors do not receive the widget or its data.
- **Read-only** — anonymous visitors can see a server-projected snapshot.
- **Visible** — currently identical to Read-only; anonymous controls remain
  disabled.

Pi-hole, UniFi, Sonos, stocks, and app shortcuts support public snapshots.
Docker, Spotify, Todo, System Status, and unrecognized widget types remain
private. Public responses never include integration credentials, account
identity, management metadata, or mutation controls.

## Kiosk Mode

Open `/kiosk` (for example `http://homedash.local:3000/kiosk`) in the browser
of a wall-mounted touch display. It is designed for 1920×1200 landscape
screens and also works on 10-inch Raspberry Pi-class panels.

- It shows the signed-in user's **web** dashboard, or the public dashboard
  when nobody is signed in. Sign in once in the kiosk browser to show private
  widgets.
- The whole dashboard is scaled to fit the screen, with no sideways
  scrolling. A short top bar has **Sleep** and **Exit kiosk** buttons.
- **Sleep schedule:** the display sleeps from 23:00 to 06:00 local time by
  default. Each display sets its own times in the URL:
  `/kiosk?sleep=22:30&wake=07:00`, or `/kiosk?sleep=off` to stay awake.
  While asleep it shows a dim clock on a near-black screen and widgets stop
  polling. Tap the screen to wake it for five minutes.
- While awake it asks the browser to keep the screen on (Screen Wake Lock).
  Browsers can't switch a monitor off or on; to power the panel down, use the
  host's own tools (for example a cron job on the Raspberry Pi).
- If the HomeDash server can't be reached, the last dashboard stays on screen
  with a **Reconnecting** notice. Everything refreshes once the server answers
  again.

## Docker Connections

Docker hosts are configured in **Settings → Integrations → Docker**. A widget
never holds an address itself — it is linked to a connection, and the server
resolves the address from that link. This is why the Docker endpoints require a
signed-in session: the container list is not public data.

A Docker widget can link multiple saved hosts. Open the widget configuration,
select the hosts to include, and use the arrow controls to set their display
order. Each host loads independently, so an unavailable host does not hide
containers from the others.

### Accepted endpoint formats

Exactly four forms are accepted. A scheme is always required.

| Form        | Example                       | Default port |
| ----------- | ----------------------------- | ------------ |
| Unix socket | `unix:///var/run/docker.sock` | n/a          |
| Plain TCP   | `tcp://192.168.1.50:2375`     | `2375`       |
| TLS         | `https://192.168.1.50:2376`   | `2376`       |
| SSH         | `ssh://user@192.168.1.50`     | `22`         |

`http://host:2375` and a bare `host:2375` are **rejected**. Earlier versions
appeared to accept them, but silently fell back to the local Docker socket — so
the widget showed _this_ machine's containers while looking correctly
configured. If a connection is rejected, re-enter it with one of the four
schemes above; nothing else needs changing.

Existing `unix:///var/run/docker.sock` connections keep working unchanged.
On upgrade, older persisted absolute socket paths such as
`/var/run/docker.sock` are normalized once to the explicit `unix://` form.
New connection submissions still require a scheme.

### Connecting over SSH

Use this when the Docker daemon is not exposed on the network — it is the safest
of the four, since nothing new is published.

1. **Generate a dedicated key.** Don't reuse a personal key:

   ```bash
   ssh-keygen -t ed25519 -N '' -C 'homedash' -f ./homedash_docker_ed25519
   ```

2. **Authorise it** for a user that can reach the Docker socket on that host:

   ```bash
   ssh-copy-id -i ./homedash_docker_ed25519.pub user@docker-host
   ```

3. **Place the key in the data volume**, owner-readable only — HomeDash refuses
   a group- or world-readable key:

   ```bash
   install -d -m 700 "$HOMEDASH_DATA_DIR/ssh"
   install -m 600 ./homedash_docker_ed25519 "$HOMEDASH_DATA_DIR/ssh/id_ed25519"
   ```

4. **Seed `known_hosts`.** Host-key checking is strict and fails closed, so this
   step is mandatory:

   ```bash
   ssh-keyscan -H docker-host >> "$HOMEDASH_DATA_DIR/ssh/known_hosts"
   chmod 600 "$HOMEDASH_DATA_DIR/ssh/known_hosts"
   ```

5. **Add the connection** as `ssh://user@docker-host` and press **Test
   Connection**. A green result means container listing genuinely works, not
   merely that the daemon answered a ping.

HomeDash never accepts, stores, or returns private key material — it only
references the path.

### When a widget shows an error

The messages are deliberately distinct, because the fixes are:

| Message                   | Where to fix it                                              |
| ------------------------- | ------------------------------------------------------------ |
| No Docker connection      | Link the widget to a connection in Settings                  |
| Invalid Docker endpoint   | Re-enter the address using one of the four forms             |
| Docker host unreachable   | On the host — the address is valid, the daemon didn't answer |
| SSH authentication failed | The key isn't authorised for that user on the host           |
| SSH host key not verified | Add the host to `known_hosts` (step 4 above)                 |
| Incompatible Docker API   | The daemon is too old for any API version HomeDash speaks    |

A widget in any of these states shows no containers at all. It will never fall
back to the local daemon.

## Project Structure

```
backend/     Fastify API server (TypeScript, Drizzle ORM, SQLite)
frontend/    React + Vite SPA (TypeScript, Tailwind, shadcn/ui)
specs/       Feature specifications and design documents
docs/        Operational documentation
```

## Data & Persistence

All persistent data lives in `HOMEDASH_DATA_DIR`:

- `homedash.db` — SQLite database (users, dashboards, widgets, settings)
- `uploads/` — uploaded images (logos, backgrounds)
- `icon-cache/` — app icons chosen in the icon picker. HomeDash downloads each
  icon once from a pinned version of the
  [dashboard-icons](https://github.com/walkxcode/dashboard-icons) set and serves
  it locally, so browsers never contact a third party and cached icons keep
  working without internet access. The folder can be deleted safely; icons are
  downloaded again when next needed.

Back up this directory to preserve all your data.
