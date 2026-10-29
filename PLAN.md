# Bar Novela — build plan

Source of truth for requirements: [PROMPT.md](PROMPT.md). This file is the plan to approve before any code is written.

## Toolchain (checked on this Mac)

| Tool | Version | Notes |
|---|---|---|
| Ruby | 3.3.0 | |
| Rails | 8.1.3 | "Rails 8" in the prompt; 8.1 is the current 8.x |
| Node / npm | 20.20 / 10.8 | Meets Vite 7's minimum (20.19) |
| Postgres | 16 (Homebrew, running) | |

## Starting without the build sheet

`docs/build-sheet.md` is still being updated, so the seed pipeline gets built and tested against **sample data** first:

- `api/db/seeds/menu.json` ships with 5 sample recipes, one per shape the real doc has:
  1. a classic with service + full builds whose service build has a "Batch" line linked to…
  2. …a batch recipe with several sizes (full / 1 L bottle / keg) and a `yield_count`,
  3. a prep (dilution mix) used as a sub-recipe,
  4. a carbonated drink with service + full + draft builds,
  5. a call classic with no spec (`needs_spec`).
- Sample slugs start with `sample-` and descriptions say "Sample — replace from build sheet", so nobody mistakes them for real specs.
- The seed removes any `sample-*` recipe that's no longer in menu.json, so the samples disappear on the first re-seed after the real doc is converted.
- When the doc lands: I convert it to menu.json (a reviewable diff), re-seed, and check the unmatched-ingredient report.

## Data model

```
users           name, email_address (unique, citext), password_digest, role (bartender|manager),
                active (default true), must_change_password (default false)
sessions        user_id, ip_address, user_agent, expires_at (null = browser session)

recipes         name, slug (unique), kind (cocktail|batch|prep), section (rotating|classics|carbonated|call, null for batch/prep),
                status (active|in_development|needs_spec|retired), base_spirit, description,
                price_cents, volume_oz (decimal), shelf_life, position, updated_by_id → users
builds          recipe_id, kind (service|full|draft|batch), label, yield_count, style
                (shaken|stirred|built|freezer_door|draft), glass, ice, garnish, instructions, notes, position
build_lines     build_id, position, quantity (decimal 10,3), heavy (bool), unit (oz|ml|L|tsp|BS|dash|drops|sprays),
                ingredient, note, linked_recipe_id → recipes, inventory_item_id → inventory_items

inventory_items name, category, unit (btl|L|case|ea), par (decimal), on_hand (decimal), location, vendor,
                recipe_id → recipes, archived (bool)
counts          user_id, location (null = full count), status (open|submitted), submitted_at
count_entries   count_id, inventory_item_id, previous, quantity (null until counted), counted_by_id → users
                unique (count_id, inventory_item_id)
batch_logs      recipe_id, build_id, user_id, label, cocktails, multiplier (decimal), note, created_at
```

Enums are Postgres string columns with Rails `enum` + check constraints. One-open-count-per-location is enforced in `StartCount` under a row lock (`Count.lock`) because "full count blocks everything" can't be a plain unique index.

## GraphQL schema (draft)

```graphql
enum RecipeKind { COCKTAIL BATCH PREP }
enum Section { ROTATING CLASSICS CARBONATED CALL }
enum RecipeStatus { ACTIVE IN_DEVELOPMENT NEEDS_SPEC RETIRED }
enum BuildKind { SERVICE FULL DRAFT BATCH }
enum BuildStyle { SHAKEN STIRRED BUILT FREEZER_DOOR DRAFT }
enum Unit { OZ ML L TSP BS DASH DROPS SPRAYS }
enum InventoryCategory { SPIRITS LIQUEURS WINE_BEER BATCHES PREPS PRODUCE SUPPLIES }
enum InventoryUnit { BTL L CASE EA }
enum Role { BARTENDER MANAGER }
enum CountStatus { OPEN SUBMITTED }

type Recipe {
  id: ID!  slug: String!  name: String!  kind: RecipeKind!  section: Section  status: RecipeStatus!
  baseSpirit: String  description: String  priceCents: Int  volumeOz: Float  shelfLife: String
  builds: [Build!]!
  usedIn: [Recipe!]!                 # recipes whose lines link here
  linkedRecipes: [Recipe!]!          # batches & preps this one uses
  # staff only
  batchLogs(limit: Int = 20): [BatchLog!]!
  inventoryItems: [InventoryItem!]!  # "Pulls from inventory"
  inventoryItem: InventoryItem       # for batches/preps: the stocked item (par tile)
  updatedAt: ISO8601DateTime!
  updatedBy: User
}
type Build { id: ID! kind: BuildKind! label: String yieldCount: Int style: BuildStyle
  glass: String ice: String garnish: String instructions: String notes: String lines: [BuildLine!]! }
type BuildLine { id: ID! quantity: Float heavy: Boolean! unit: Unit ingredient: String! note: String
  linkedRecipe: Recipe }

type User { id: ID! name: String! emailAddress: String! role: Role! active: Boolean! mustChangePassword: Boolean! }
type InventoryItem { id: ID! name: String! category: InventoryCategory! unit: InventoryUnit! par: Float!
  onHand: Float! location: String vendor: String archived: Boolean! belowPar: Boolean! recipe: Recipe }
type Count { id: ID! location: String status: CountStatus! user: User! submittedAt: ISO8601DateTime
  createdAt: ISO8601DateTime! entries: [CountEntry!]! countedCount: Int! totalCount: Int! }
type CountEntry { id: ID! item: InventoryItem! previous: Float quantity: Float countedBy: User }
type BatchLog { id: ID! label: String cocktails: Int multiplier: Float note: String user: User! build: Build createdAt: ISO8601DateTime! }
type InventorySummary { belowParCount: Int! lastCount: Count openCountsCount: Int! }
type OrderSheetVendor { vendor: String! lines: [OrderSheetLine!]! }
type OrderSheetLine { item: InventoryItem! suggestedOrder: Float! }
type UserError { field: String message: String! }

type Query {
  recipes(kind: RecipeKind, section: Section, search: String, includeRetired: Boolean = false): [Recipe!]!
  recipe(slug: String!): Recipe
  me: User
  inventoryItems(category: InventoryCategory, search: String): [InventoryItem!]!   # staff
  inventorySummary: InventorySummary!                                               # staff
  orderSheet: [OrderSheetVendor!]!                                                  # staff
  counts(status: CountStatus): [Count!]!                                            # staff
  count(id: ID!): Count                                                             # staff
  countLocations: [String!]!                                                        # staff
  users: [User!]!                                                                   # manager
}

type Mutation {
  signIn(emailAddress: String!, password: String!, rememberMe: Boolean = false): SignInPayload!   # { user, errors }
  signOut: SignOutPayload!
  changePassword(currentPassword: String!, newPassword: String!): ChangePasswordPayload!
  createRecipe(input: RecipeInput!): RecipePayload!          # manager; input nests builds → lines
  updateRecipe(id: ID!, input: RecipeInput!): RecipePayload! # manager; replaces builds/lines
  retireRecipe(id: ID!): RecipePayload!                      # manager
  logBatch(buildId: ID!, cocktails: Int, multiplier: Float, note: String): LogBatchPayload!
  createInventoryItem(input: InventoryItemInput!): InventoryItemPayload!            # manager
  updateInventoryItem(id: ID!, input: InventoryItemInput!): InventoryItemPayload!   # manager
  archiveInventoryItem(id: ID!): InventoryItemPayload!                               # manager
  startCount(location: String): CountPayload!               # null = full count; resumes if open
  saveCountEntries(countId: ID!, entries: [CountEntryInput!]!): SaveCountEntriesPayload!  # { entries, errors }
  submitCount(countId: ID!): CountPayload!
  createUser(input: CreateUserInput!): UserPayload!          # manager; sets must_change_password
  updateUser(id: ID!, input: UpdateUserInput!): UserPayload! # manager; deactivate → destroy sessions
}
```

Two additions beyond the prompt: `countLocations` (feeds the location chips) and `Recipe.linkedRecipes` / `Recipe.inventoryItem` (feed "Batches & preps used" and the par tile). Search uses a Postgres `ILIKE` across name, base spirit, description and a join on build line ingredients; no full-text index needed at this size.

Limits: `max_depth 12`, `max_complexity 300`, `default_max_page_size` not needed (lists are small and unpaginated).

## Screens & routes

| Route | Screen | Access |
|---|---|---|
| `/` | The Book | public |
| `/recipes/:slug` | Cocktail detail, or batch detail when `kind` is batch/prep | public |
| `/batches` | Batches & preps list | public |
| `/sign-in?next=` | Sign in (+ set-password step) | public |
| `/recipes/new`, `/recipes/:slug/edit` | Recipe editor | manager (lazy) |
| `/inventory` | Inventory dashboard + item sheet | staff (lazy) |
| `/inventory/order-sheet` | Printable order sheet | staff (lazy) |
| `/count` | Count step 1 (location / resume) | staff (lazy) |
| `/count/:id` | Count step 2 (one item per screen, `?i=` index) | staff (lazy) |
| `/count/:id/review` | Count step 3 | staff (lazy) |
| `/account` | Account + staff management | staff (lazy) |

The prompt doesn't describe the recipe editor screen. Plan: a plain form — recipe fields, then a repeatable Build card (kind, label, yield, style, glass, ice, garnish, instructions, notes) with a repeatable line list (qty, heavy, unit, ingredient, note, linked recipe, inventory item). Functional, not fancy.

## Components (`web/src/components`)

- **Primitives:** Button (primary / secondary / ghost, sizes), Chip, Segmented, Card, Badge, Input, Textarea, Select, Checkbox, Sheet (bottom sheet < 900px, dialog ≥ 900px), Eyebrow, DisplayHeading, Icon set (inline SVG).
- **Recipe:** MetaStrip, SpecRow, SpecList, MethodSteps, NotesBox, RecipeCard, PhotoPlaceholder, Breadcrumb.
- **Batch:** Scaler (pure math in `lib/scale.ts`, `lib/units.ts`), SizeTabs, BatchLogList, LogBatchSheet, BottleLabel (print).
- **Layout:** AppShell, Logo (BAR / NOVELA with the star in the O), TopNav, BottomTabBar, ThemeToggle, FilterSidebar / FilterSheet, RequireStaff / RequireManager route guards.
- **Inventory:** SummaryTile, InventoryRow (phone), InventoryTable (desktop), ItemSheet, OrderSheet.
- **Count:** LocationPicker, CountStepper (− / qty / +), QuickButtons, ProgressBar, CountReview.
- **Account:** ThemePicker, ChangePasswordForm, StaffList, AddStaffSheet.

## Build order (one commit per step)

1. **Scaffold:** `git init`, `rails new api --api -d postgresql`, Vite React-TS app in `web/`, root README stub, `.gitignore`s.
2. **Auth backend:** User/Session models, cookie middleware, NovelaSchema base with error codes, `signIn` / `signOut` / `me` / `changePassword`, rate limit; schema tests + cookie request tests.
3. **Recipe backend:** recipe/build/line models, public queries, search, Dataloader sources, staff-only field guards; sample `menu.json` + idempotent seed loader; tests (public access, UNAUTHENTICATED, retired hiding, seed twice).
4. **Schema pipeline:** `rake graphql:schema:dump`, drift test, GraphQL Codegen in `web/` (`npm run codegen`).
5. **Web foundation:** Tailwind v4 tokens, fonts, no-flash theme script + theme-color sync, Apollo client + error link, router, AppShell (header, top nav, bottom tab bar), shared primitives.
6. **The Book + cocktail detail** (filters, search, spec toggles, oz/ml, meta strip, linked batches).
7. **Batches list + batch detail + scaler**, with Vitest for scale/units.
8. **Sign in + Account basics** (theme picker, change password, set-password step, redirect back).
9. **Inventory backend + dashboard** (summary, list/table, item sheet, order sheet).
10. **Count flow** backend + three screens, optimistic saves + RetryLink; count tests.
11. **Staff extras:** log batch + batch logs, print spec card / bottle label, recipe editor, retire.
12. **Staff management:** users query, create/update/deactivate.
13. **Polish:** manifest + favicon, contrast and 390px pass, eslint/tsc clean, README.

After each step: Rails tests, `tsc --noEmit`, eslint and Vitest pass before the commit.
