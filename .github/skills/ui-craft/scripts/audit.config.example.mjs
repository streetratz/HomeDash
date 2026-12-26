// Copy next to your evidence folder (outside Git if the repo has private-data rules) and edit.
// Run:  node <skill>/scripts/sweep.mjs --config audit.config.mjs --out <evidence> --from <app dir with playwright>
//       node <skill>/scripts/probe.mjs --config audit.config.mjs --out <evidence> --from <same>
//       node <skill>/scripts/summarize.mjs <evidence>
// Start the app against SYNTHETIC data first (test server, mocks, storybook, seeded DB).
export default {
  baseUrl: "http://127.0.0.1:4173",

  // Loading states: mock data loads instantly, so hold API requests to see spinners, skeletons
  // and flashes. 0 turns it off. apiMatch defaults to fetch/xhr; or a glob, RegExp or (request) => bool.
  latencyMs: 1500,
  // apiMatch: "**/api/**",
  // loadingAtMs: 600,                       // when the mid-load snapshot is taken
  // loadingViewports: ["m390", "d1440"],

  // Optional: sign in / seed once. Return { storageState } (Playwright), { cookies },
  // and any { vars } your routes need (e.g. seeded entity ids).
  async setup({ browser, baseUrl }) {
    const ctx = await browser.newContext();
    // Example API login (adjust or delete):
    // await ctx.request.post(baseUrl + "/api/login", { data: { user: "test", password: "test-only" } });
    // Example UI login:
    // const page = await ctx.newPage(); await page.goto(baseUrl + "/login");
    // await page.getByLabel("Username").fill("test"); await page.getByLabel("Password").fill("test-only");
    // await page.getByRole("button", { name: /sign in/i }).click(); await page.waitForURL("**/");
    const storageState = await ctx.storageState();
    await ctx.close();
    return { storageState, vars: {} };
  },

  // Every route. A function receives vars from setup.
  routes: (vars) => [
    ["home", "/"],
    ["settings", "/settings"],
    // ["item-detail", `/items/${vars.itemId}`],
  ],

  // Every overlay/state: [name, path, async (page, vp, vars) => { ...open it... }]
  interactions: [
    // ["filters-open", "/", async (p) => p.getByRole("button", { name: /filter/i }).click()],
    // ["menu-open", "/", async (p) => p.getByRole("button", { name: /more/i }).click()],
    // ["dialog-open", "/settings", async (p) => p.getByRole("button", { name: /add/i }).click()],
    // ["scrolled", "/", async (p) => { await p.mouse.wheel(0, 4000); await p.waitForTimeout(500); }],
    // Error state, so vagueErrors can see the messages:
    // ["form-errors", "/settings", async (p) => p.getByRole("button", { name: /save/i }).click()],
    // Empty state (filter that matches nothing):
    // ["list-empty", "/?q=zzzz-no-match", async () => {}],
  ],

  // Paths visited without a session (login, public pages).
  signedOut: ["/"],

  // Optional overrides.
  // viewports: [...], darkAt: ["m390", "d1440"], settleMs: 400, keyboardSteps: 40,
  // Full-page screenshots except for virtualised/infinite views:
  fullPage: (name) => !/^(home|feed|photos)/.test(name),

  probes: {
    // Chrome above first content on phones/desktop, normal and with filters active.
    spaceBudget: [
      { name: "home", path: "/", firstContent: "main [data-first-item], main li, main article, main img" },
      // { name: "home-filtered", path: "/?status=open&type=a", firstContent: "main li" },
    ],
    // Sibling pages whose headers/tabs/actions must not move.
    stability: [
      {
        group: "settings",
        pages: [["general", "/settings"], ["profile", "/settings/profile"]],
        landmarks: { heading: "main h1", tabs: "[role=tablist]", content: "main", primary: "main header button" },
      },
    ],
    // Back from an opened item must return to the same scroll position.
    // scrollRestore: [{ name: "home-list", path: "/", scrollTo: 1500 /*, open: async (p) => p.locator("main li a").nth(10).click() */ }],
    // Scroll each sideways-scrolling table fully across at 360 px; the identity column must not move or be covered.
    // List every table variant, including selectable ones (checkbox column first).
    // stickyColumns: [{ name: "users-table", path: "/users" }, { name: "users-selectable", path: "/users?select=1", identity: "td.name" }],
    // shift: [...]  // defaults to routes
  },

  async teardown() {},
};
