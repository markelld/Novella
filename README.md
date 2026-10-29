# Bar Novela

The bar's recipe bible and back-of-house inventory.

- **The Book** (public): cocktails, batches and preps, search, and a batch scaler. No sign-in needed.
- **Inventory** (staff only): stock levels, counts, batch logs, the order sheet and staff management.

| Folder | What's in it |
|---|---|
| `api/` | Rails 8 API + graphql-ruby, Postgres. One endpoint: `POST /graphql`. |
| `web/` | React 19 + TypeScript + Vite + Tailwind v4 + Apollo Client. |
| `docs/build-sheet.md` | The bar's recipe doc, the source for `api/db/seeds/menu.json`. |

## Setup

You need Ruby 3.4 (see `.ruby-version`), Node 20.19+ and Postgres running locally.

```bash
cd api
bin/setup --skip-server   # bundle install + db:prepare (creates, migrates and seeds)
bin/rails s               # http://localhost:3000
```

In a second terminal:

```bash
cd web
npm install
npm run codegen           # typed GraphQL documents from api/schema.graphql
npm run dev               # http://localhost:5173 (proxies /graphql to :3000)
```

Open http://localhost:5173.

### Dev logins

Created by the seed in development only. Password for both: `novela-dev`.

| Email | Role |
|---|---|
| `manager@novela.test` | Manager |
| `bartender@novela.test` | Bartender |

## Updating the menu

The seed reads `api/db/seeds/menu.json`, which is converted from `docs/build-sheet.md`. Until the build sheet is ready, it holds **sample data**: every sample recipe's slug starts with `sample-`, and every sample inventory item's name starts with `Sample `.

When the doc changes:

1. Update `api/db/seeds/menu.json` to match (one recipe per drink, with its service/full/draft or batch builds).
2. Re-seed:

   ```bash
   cd api && bin/rails db:seed
   ```

Re-seeding is safe to repeat:

- Recipes are matched by slug, and their builds are replaced.
- Inventory items are matched by name and only ever created. A manager's par, on hand, location and vendor are never overwritten.
- Sample recipes and items that are no longer in the file are removed.
- At the end, the seed lists any recipe line it couldn't match to an inventory item by name, so you can fix the names.

## After changing the GraphQL schema

```bash
cd api && bin/rails graphql:schema:dump   # rewrites api/schema.graphql
cd web && npm run codegen                 # regenerates web/src/gql
```

A Rails test fails if `schema.graphql` is out of date, so a stale schema can't slip through.

## Checks

```bash
cd api && bin/rails test && bin/rubocop
```

```bash
cd web && npm run typecheck && npm run lint && npm test
```

## How access works

- Everything in The Book is public. Retired recipes are hidden from the public (`recipes` and `recipe(slug)`); signed-in staff see them with the **Retired** filter.
- Staff-only data is blocked in the schema, field by field. A field or type declares `access: :staff` or `access: :manager`:
  - Signed out → GraphQL error with `extensions.code = "UNAUTHENTICATED"`.
  - Wrong role → `"FORBIDDEN"`.
- Public screens never request staff fields. Staff extras load in a separate query that only runs when someone is signed in.
- Sign-in sets a signed, httpOnly, SameSite=Lax session cookie. "Keep me signed in" makes it last 30 days; otherwise it's a browser-session cookie, with a 16-hour cap on the server.
- Sign-in is rate-limited to 10 attempts per IP + email every 3 minutes (`RATE_LIMITED`).
- There's no public sign-up. Managers add staff with a temporary password, and the new person must choose their own on first sign-in.
- Deactivating someone ends all of their sessions.
- `/graphql` only accepts JSON `POST`s.

## Counts

- Only one count can be open per location. A full count blocks every location, and a location count blocks a full count.
- Starting a count for a location that already has one open resumes it, whoever started it.
- Entries save as you go, with retries if the connection drops. Submit stays blocked until every save has landed.
- Submitting writes each counted quantity to on hand in one transaction. Uncounted items keep their current number.
