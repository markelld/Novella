Build "Bar Novela": a mobile-first web app for a cocktail bar. It has two parts:
(1) "The Book": a PUBLIC recipe bible for cocktails, liquor batches and preps.
(2) Inventory: STAFF ONLY, behind a login.

Stack:
- Backend: Ruby on Rails 8 (API-only) + graphql-ruby, Postgres.
- Frontend: React 19 + TypeScript + Vite + Tailwind CSS v4 + Apollo Client, with GraphQL Code Generator for typed queries/hooks.

Monorepo:
  /api   → Rails + GraphQL API (single endpoint: POST /graphql)
  /web   → React app (Vite dev server proxies /graphql → localhost:3000)
  /docs/build-sheet.md → the bar's current recipe doc (source for seeds)

Before writing code: read docs/build-sheet.md, then show me your plan (data model, GraphQL schema with types/queries/mutations, screen list, component list). Wait for my OK, then build in small steps and commit after each working step.

━━━━━━━━━━━━━━━━ ACCESS & AUTH ━━━━━━━━━━━━━━━━
- The Book (cocktails, batches, preps) is PUBLIC: anyone can browse, search and use the batch scaler without signing in.
- Inventory, counts, batch logs and staff management need a login.
- Signed-out visitors never see staff-only data. Staff-only fields (inventory levels, batch logs, "last edited by", "pulls from inventory") must be blocked at the field level in GraphQL, not just hidden in the UI. Hide "Log a batch made" and Edit buttons until a staff member signs in.
- Auth: Rails 8 built-in authentication (has_secure_password + Session model), with a signed, httpOnly, SameSite=Lax session cookie set by the signIn mutation and cleared by signOut.
  • API-only Rails has no cookies by default: add the ActionDispatch::Cookies middleware, include ActionController::Cookies in GraphqlController, and pass `cookies` into the GraphQL context so the signIn/signOut resolvers can set and clear the session cookie.
  • "Keep me signed in": signIn takes rememberMe. Checked → the cookie expires in 30 days. Unchecked → a browser-session cookie.
- Rate-limit signIn to 10 attempts / 3 min per IP + email. Do this INSIDE the signIn mutation with a Rails.cache counter (Rails' controller `rate_limit` would throttle every GraphQL call, since there's only one endpoint). Over the limit → a GraphQL error with extensions { code: "RATE_LIMITED" }. Use memory_store in the test environment so the limit is testable.
- No public sign-up. Managers create staff accounts with a temporary password; the user must set a new password on first sign-in (must_change_password flag).
- Every staff member can change their own password from Account (current password + new password).
- Roles: bartender, manager.
  • bartender: everything public + run inventory counts, log batches made.
  • manager: everything above + create/edit/retire recipes, edit par/vendor/location, add/archive inventory items, manage staff.
- Deactivating a user kills their sessions.
- Retired recipes are hidden from the public, in both `recipes` and `recipe(slug)` (returns null). Signed-in staff can see them with a "Retired" filter.

━━━━━━━━━━━━━━━━ GRAPHQL API ━━━━━━━━━━━━━━━━
- graphql-ruby with a single NovelaSchema. Put current_user and cookies in the context, resolving current_user from the session cookie in GraphqlController.
- Authorization lives in the schema:
  • A base `authorized?` helper for types and fields.
  • graphql-ruby returns null silently for unauthorized fields by default. Override `unauthorized_object` and `unauthorized_field` in NovelaSchema to raise instead.
  • Unauthenticated → GraphQL error with extensions { code: "UNAUTHENTICATED" }; wrong role → { code: "FORBIDDEN" }.
- Mutations return { <object>, errors: [UserError { field, message }] } for validation problems rather than raising top-level errors.
- Avoid N+1s with GraphQL::Dataloader (sources for has_many and belongs_to). Set max_depth and max_complexity.
- CSRF: /graphql only accepts POST with Content-Type application/json, so GET requests (including mutations) are refused.
- Decimals are exposed as Float, rounded to 2 places.
- Every object type exposes `id: ID!`.
- Dump the schema to /api/schema.graphql (rake task). The web app's codegen reads that file, so types never drift. Add `npm run codegen`. Add a Rails test that fails when schema.graphql doesn't match the live schema.

Queries (public unless marked):
  recipes(kind, section, search, includeRetired[staff]): [Recipe!]!
  recipe(slug): Recipe
  me: User (null when signed out)
  inventoryItems(category, search) [staff]
  inventorySummary [staff]: belowParCount, lastCount { submittedAt, user }, openCountsCount
  orderSheet [staff]: below-par items grouped by vendor, with suggested order (par − onHand)
  counts [staff], count(id) [staff]
  users [manager]

Mutations:
  signIn(emailAddress, password, rememberMe), signOut
  changePassword(currentPassword, newPassword) [staff]
  createRecipe / updateRecipe / retireRecipe [manager] (nested builds + lines input)
  logBatch(buildId, cocktails, multiplier, note) [staff]
  createInventoryItem / updateInventoryItem / archiveInventoryItem [manager]
  startCount(location) [staff]: resumes the open count for that location if one exists
  saveCountEntries(countId, entries: [{ countEntryId, quantity }]) [staff]
  submitCount(countId) [staff]
  createUser / updateUser [manager] (can't demote yourself; deactivating ends their sessions)

Recipe type fields: id, slug, name, kind, section, status, baseSpirit, description, priceCents, volumeOz, shelfLife, builds, usedIn, and staff-only: batchLogs, inventoryItems, updatedAt/updatedBy.
User type fields: id, name, emailAddress, role, active, mustChangePassword.

━━━━━━━━━━━━━━━━ DATA MODEL ━━━━━━━━━━━━━━━━
Recipe: name, slug, kind (cocktail | batch | prep), section (rotating | classics | carbonated | call),
  status (active | in_development | needs_spec | retired), base_spirit, description (menu line),
  price_cents, volume_oz, shelf_life (text, e.g. "2 weeks", nullable), position
Build (belongs_to recipe; a recipe has several): kind (service | full | draft | batch), label
  (e.g. "Full batch", "1 L bottle", "Keg batch"), yield_count (cocktails per batch, nullable),
  style (shaken | stirred | built | freezer_door | draft, nullable), glass, ice, garnish,
  instructions, notes
  ⚠ Don't name a column "method" (it collides with Object#method).
BuildLine (belongs_to build): quantity (decimal), heavy (boolean, the "1+ oz" heavy pour), unit
  (oz, ml, L, tsp, BS, dash, drops, sprays), ingredient, note, linked_recipe_id (optional: points a
  service build's "Batch" line at its batch recipe), inventory_item_id (optional: the bottle this
  line pours from)
InventoryItem: name, category (spirits | liqueurs | wine_beer | batches | preps | produce | supplies),
  unit (btl, L, case, ea), par, on_hand, location (Well, Back bar, Walk-in, Freezer…), vendor,
  recipe_id (optional, links house batches/preps to their recipe), archived
User: name, email_address, password_digest, role, active, must_change_password
Count: user, location (nullable = full count), status (open | submitted), submitted_at
CountEntry: count, inventory_item, previous (on_hand when the count started), quantity (nullable until counted), counted_by (user)
BatchLog: recipe, build, user, label (copied from the build), cocktails, multiplier, note, created_at

Rules:
- Cocktails show the SERVICE build by default with a toggle to FULL (and DRAFT when one exists).
- Lines with a linked recipe render as links to that batch. Batch pages show "Used in" (reverse links).
- "Pulls from inventory" on a recipe = the inventory items linked from its build lines, plus the items whose recipe_id points at its linked batches.
- At most one open count per location at a time. A full count can't start while any count is open, and no location count can start while a full count is open. startCount resumes the existing open count for that location, whoever started it; anything else blocked returns a UserError naming who has the count open.
- Submitting a count writes each counted quantity to on_hand in one transaction. Uncounted items are left alone.

━━━━━━━━━━━━━━━━ SEEDS ━━━━━━━━━━━━━━━━
Convert docs/build-sheet.md into db/seeds/menu.json (reviewable data), then write db/seeds.rb to load it. The seed must be idempotent: match recipes by slug and replace their builds, so I can re-seed whenever the doc changes. The doc has:
- Sections: Rotating, Novela Classics, Carbonated, Call Classics. Call classics with no spec yet → status needs_spec. Anything marked "LATER" → in_development.
- Each drink appears as a full build AND a service build (some carbonated drinks also have a draft build). Merge each into ONE recipe with multiple builds.
- "Batching for service" → batch recipes with yield_count ("67 cocktails" → 67). Batches with several sizes (full / small / 1 L bottle / keg / non-keg) → one recipe with multiple batch builds. Sub-preps like the Negroni Dilution Mix → kind prep.
- Link service-build lines like "Spirit Batch" / "Batch" / "Mix from draft" to the right batch recipe.
- Link build lines to inventory items by exact name match. Print the lines that didn't match at the end of the seed so I can review them.
- Copy specs exactly as written. Don't "fix" anything; the owner is updating the doc.
- Starter inventory: every bottle, liqueur, beer, batch and prep named in the doc. Leave par at 0 for a manager to set. Re-seeding must never overwrite par, on_hand, location or vendor on existing items.
- Two dev users (one manager, one bartender), in development only.

━━━━━━━━━━━━━━━━ DESIGN SYSTEM ━━━━━━━━━━━━━━━━
Brand: the logo is a small, wide-tracked "B A R" stacked above a heavy condensed "NOVELA" whose O holds a 4-point star cutout. Cream lettering on deep oxblood, with a slightly worn, printed feel. The app should feel like the bar: moody, confident and editorial, not a generic SaaS dashboard.

Logo lockup in the header: "BAR" in Anton 12px, letter-spacing 8px, centered over "NOVELA" in Anton 34px. On Sign in, scale it up to ~22px / 88px. Favicon: the 4-point star in cream on oxblood.

Typography (Google Fonts):
- Display: Anton, always UPPERCASE. Use it for the logo, page titles (72px desktop / 44px phone), drink names (cards 24–26px, detail page 88px desktop / 52px phone), section headings (28–30px) and big numbers (spec amounts 26px, count quantity 64px).
- Body: DM Sans 400/500/700, plus italic 400 for menu descriptions. Base 16px, line-height 1.5.
- Eyebrow labels: 12–13px, uppercase, letter-spacing 2–3px, muted color (e.g. "FALL 2026 BUILDS", "NOVELA CLASSIC · GIN OR MEZCAL").

Color tokens. Light and dark are both first-class.
                DARK (default, bar mode)   LIGHT (daytime / prep)
  bg            #2A0D0C                    #F4EBD7
  surface       #3A1513                    #FBF6EA
  surface-2     #4A1C19                    #EFE2C6
  line          #5A2A25                    #DCC9A6
  ink           #EFE3C8                    #3A0F0D
  muted         #C9B79A                    #7A5048
  warn          #E8A33D                    #8A4B00
All text must meet WCAG AA (4.5:1) in both themes. Never use color alone for status (pair it with a text label).

━━━━━━━━━━━━━━━━ TAILWIND v4 SETUP ━━━━━━━━━━━━━━━━
- Use @tailwindcss/vite. All config lives in CSS (src/index.css). No tailwind.config.js.
- Define the raw tokens as CSS variables under [data-theme="dark"] and [data-theme="light"], then map them with @theme inline so the utilities swap automatically:
    @theme inline {
      --color-bg: var(--bg); --color-surface: var(--surface); --color-surface-2: var(--surface-2);
      --color-line: var(--line); --color-ink: var(--ink); --color-muted: var(--muted); --color-warn: var(--warn);
      --font-display: "Anton", sans-serif; --font-sans: "DM Sans", system-ui, sans-serif;
    }
  → usage: bg-bg, bg-surface, border-line, text-ink, text-muted, text-warn, font-display.
- Theme: respect prefers-color-scheme, allow a manual override (System / Light / Dark) saved in localStorage, and set data-theme on <html> with an inline script in index.html before first paint (no flash). The same script, and every later theme change, also updates <meta name="theme-color"> to the active theme's bg (media-query theme-color tags can't follow a manual override). Also add `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));` for the rare one-off.
- Breakpoints: Tailwind defaults, plus a `nav` breakpoint at 900px (@theme { --breakpoint-nav: 56.25rem; }) where the bottom tab bar switches to the top nav.
- Build shared components (Button, Chip, Segmented, Card, Badge, Input, Sheet/Dialog, MetaStrip, SpecRow) so classes aren't copy-pasted. Use clsx + tailwind-merge for variants. No component library.

Component specs:
- Primary button: bg-ink text-bg font-bold rounded-[10px] h-12 to h-[52px].
- Secondary button: transparent, 1px border-line, text-ink.
- Chips/filters: rounded-full h-11, 1px border-line. Active = bg-ink text-bg.
- Segmented toggles (Service/Full, oz/ml): a pill group with border-line. The active segment is filled ink.
- Cards: bg-surface border border-line rounded-[14px] p-5. No shadows, no gradients.
- Meta strip: cells divided by 1px line, each an eyebrow over an 18px bold value; wraps on phones (grid auto-fit minmax(150px,1fr)).
- Spec rows: ingredient left (18px), amount right in font-display 26px. Heavy pours show "1+ oz". Linked batches show an arrow and are tappable.
- Badges: small pills. "In R&D" / "Needs spec" / "Below par" use text-warn border-warn; neutral uses text-muted border-line.
- Inputs: h-[50px], bg-bg or bg-surface, border-line, rounded-[10px], focus-visible:outline-2 outline-ink outline-offset-2.
- Icons: inline SVG line icons, stroke 2, currentColor. No emoji, no icon fonts.
- Photo placeholders: bg-surface-2 boxes with a small uppercase label until real photos are uploaded.

━━━━━━━━━━━━━━━━ LAYOUT & MOBILE ━━━━━━━━━━━━━━━━
Design phone-first at 390px, then scale up.
- Phone (< 900px): compact header (logo left, theme toggle right). A fixed bottom tab bar with Book, Batches, Inventory and Account, using pb-[env(safe-area-inset-bottom)]. 16px side gutters.
- Desktop (≥ 900px): top nav with the logo left; links for The Book, Batches & preps and Inventory; and on the right a user pill (name · role, Sign out) or a "Staff sign in" button. No bottom bar. Content max-w-[1200px] with 40px gutters. The Book gets a left filter sidebar (base spirit, style, ice); on phones the filters move into a "Filters" bottom sheet.
- Signed out: the Inventory tab shows a lock icon and opens Sign in, then returns to Inventory after login. The Account tab becomes "Sign in".
- Touch targets ≥ 44px. Count-screen buttons ≥ 80px.
- No horizontal page scroll at any width. Wide tables scroll inside their own container.
- Add a web app manifest and the theme-color meta (kept in sync by the theme script) so staff can "Add to Home Screen".

━━━━━━━━━━━━━━━━ SCREENS ━━━━━━━━━━━━━━━━
1. THE BOOK (home, public)
   Eyebrow "Fall 2026 builds", then "THE BOOK" in display type. Below that:
   - Full-width search (matches name, spirit, menu description AND ingredients).
   - Section chips: All / Rotating / Novela Classics / Carbonated / Call Classics.
   - Card grid (1 column on phone, auto-fill minmax 240px on desktop). Card = spirit eyebrow + section/status badge, drink name in Anton, italic menu description, and a divider row with price (bold) and "~6 oz · Collins" (from the service build).
   - Below the grid: "BATCHING FOR SERVICE" quick links to batches.
   - Managers also see "+ New recipe".

2. COCKTAIL DETAIL (public)
   - Breadcrumb (The Book / Novela Classics / Negroni).
   - Eyebrow "Novela Classic · Gin or Mezcal", drink name in huge display type, and the italic menu description.
   - Meta strip: Price · oz | Glass | Ice | Style | Garnish. These values come from the selected build.
   - SPEC section: Service / Full / Draft toggle + oz/ml toggle, a one-line hint about what the selected build is for, then spec rows.
   - BUILD section: numbered method steps (split instructions into sentences).
   - Notes box (dashed border-line), e.g. the spicy option.
   - Side column on desktop (stacked below on phone): reference photo placeholder, "Batches & preps used" (links), and "Pulls from inventory" (staff only).
   - Managers also see "Print spec card" (print styles: black on white) and "Edit".

3. BATCHES & PREPS list (public): grouped Batches / Preps, with name, yield ("67 cocktails") and the drink it's used in.

4. BATCH DETAIL (public)
   - Eyebrow "Full batch · Pre-diluted · Freezer door", name in display type.
   - Size tabs when there are multiple builds (Full batch / 1 L bottle / Keg / Non-keg).
   - SCALER card: if the build has yieldCount, pick a cocktail count (preset chips at the build's yield, ½ and 2×, plus a number input); otherwise use multiplier chips (½× 1× 2× 3×). Unit toggle: As written / oz / ml (convert oz↔ml↔L; leave tsp/BS/dash/drops alone; show ml ≥ 1000 as L). Ingredient rows show the scaled amounts in Anton. Show the total yield at the bottom. The scaler runs entirely client-side.
   - Sub-recipe card (e.g. the Negroni Dilution Mix) and the method steps.
   - Side tiles: per-drink pour, base spirit, shelf life, and par (staff only, from the linked inventory item).
   - "Used in" links.
   - Staff only: "Log a batch made" (records size + who + when) and "Print bottle label" (name, date, initials, batch size). There's also a recent batch log list with date, size and who made it.

5. SIGN IN
   - Centered: large logo, then a card with "STAFF SIGN IN", "Inventory, counts and ordering are staff only."
   - Email + password fields, "Keep me signed in on this device" (rememberMe), primary "Sign in" button, "New here? Ask a manager to set up your account."
   - Wrong password shows an inline error. RATE_LIMITED shows a friendly "try again in a few minutes" message.
   - If mustChangePassword is true after sign-in, show a "Set your password" step before continuing.

6. INVENTORY DASHBOARD (staff)
   - Header actions: "Start count" (primary), "+ Add item" and "Build order sheet" (managers).
   - Summary tiles: Below par (big warn number), Last full count (date + who), Open counts, Preps expiring (placeholder for later).
   - Category chips (All / Spirits / Liqueurs & vermouth / Wine & beer / Batches / Preps / Produce / Supplies) + search.
   - Phone: stacked rows (name bold; "Back bar · par 4" muted; on-hand number right-aligned; Below par badge).
   - Desktop: table with Item / Category / On hand / Par / Location / Status / Vendor, inside an overflow-x-auto container.
   - Managers tap an item to open an edit sheet (bottom sheet on phone, dialog on desktop) with name, category, unit, par, location, vendor and linked recipe, plus Archive.
   - "Build order sheet" lists everything below par with the suggested order (par − on hand), grouped by vendor, and is printable.

7. COUNT FLOW (staff; built for one hand behind the bar)
   - Step 1: pick a location (chips from the item locations) or "Full count". If an open count exists, offer "Resume" (show who started it). If the count is blocked by another open count, show the UserError message.
   - Step 2: one item per screen.
     • Top bar: back arrow, "COUNT · BACK BAR" eyebrow, "12 / 40" in Anton, Pause.
     • A thin progress bar.
     • Item card: photo placeholder, category · location, name in Anton 34px, "Par 4 btl · Last count 2.8".
     • Big − / + buttons (84px square) step by 0.1, with the quantity in Anton 64px between them; tap the number to type.
     • Quick buttons: +1 full, ¾, ½, ¼.
     • Bottom bar: "Back" + primary "Save & next" (becomes "Finish & review").
     • Save entries with saveCountEntries as you go, using an Apollo optimistic response. Wrap the link chain in RetryLink so saves retry while the connection drops. Show a small "Unsaved" marker on any entry whose save hasn't succeeded, and block "Submit count" until none are left. Offline saves don't need to survive a page reload.
   - Step 3: review. List uncounted items and big variances (> ±1 unit vs previous), then "Submit count".

8. ACCOUNT (staff)
   - Name, role, theme picker (System / Light / Dark), change password, sign out.
   - Managers: a staff list with role badges, "Add staff" (name, email, temp password, role) and Deactivate.

━━━━━━━━━━━━━━━━ ENGINEERING ━━━━━━━━━━━━━━━━
- Frontend:
  • react-router. Apollo Client with credentials: "include" and typePolicies keyed by id on every type.
  • Public screens never put staff-only fields in their main query. Fetch them in a separate query that only runs when `me` is staff (or with `@include(if: $isStaff)`), so a signed-out visitor never triggers UNAUTHENTICATED on a public page.
  • An error link handles the codes: UNAUTHENTICATED inside a staff route → Sign in, then back afterwards; on public routes it's ignored. FORBIDDEN → an inline "Managers only" message. RATE_LIMITED is handled by the Sign in screen.
  • GraphQL Code Generator (client preset) generates typed documents from /api/schema.graphql.
  • Lazy-load the staff routes.
- Backend: GraphQL::Dataloader for associations; max_depth / max_complexity set; consistent UserError payloads.
- Tests:
  • Rails: schema-level tests (NovelaSchema.execute with a context) covering:
    – recipes being public, and retired recipes hidden from the public in both recipes and recipe(slug);
    – staff-only fields returning UNAUTHENTICATED when signed out;
    – bartender vs manager permissions (FORBIDDEN);
    – startCount resume and the one-open-count-per-location rule;
    – saveCountEntries and submitCount updating on_hand (uncounted items unchanged);
    – seeds loading twice without duplicating or overwriting par/on_hand;
    – schema.graphql matching the live schema.
    Plus request tests for the signIn cookie (set, httpOnly, rememberMe expiry), signOut clearing it, and signIn returning RATE_LIMITED after 10 attempts.
  • Frontend: tsc --noEmit and eslint clean, plus Vitest for the batch scaler math and unit conversion.
- README: setup (bin/setup → db:prepare → bin/rails s; npm install → npm run codegen → npm run dev), dev logins, and how to re-seed after the doc changes or regenerate types after schema changes.
