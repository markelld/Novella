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

Created by the seed in development only. Password for all of them: `novela-dev`.

| Email | Role |
|---|---|
| `admin@novela.test` | Admin |
| `owner@novela.test` | Owner |
| `director@novela.test` | Beverage director |
| `head@novela.test` | Head bartender |
| `bartender@novela.test` | Bartender |

## Updating the menu

`docs/build-sheet.md` is the bar's recipe doc and the source of truth. The seed reads `api/db/seeds/menu.json`, which is generated from it.

When the doc changes:

1. Replace `docs/build-sheet.md` (Google Docs: File → Download → Markdown).
2. Convert and re-seed:

   ```bash
   cd api
   bin/rails menu:convert   # rewrites db/seeds/menu.json, lists anything it couldn't place
   bin/rails db:seed
   ```

The converter (`api/lib/build_sheet.rb`) keeps amounts and wording exactly as written. A few things the doc leaves implicit are listed in tables at the top of that file: which batch a service line like "Batch" pours from, which bottle a line means when the wording differs, base spirits, and how the "Batching for service" blocks group into recipes. A new batch block or drink section has to be added there.

A Rails test fails if `menu.json` is out of date with the doc.

Re-seeding is safe to repeat:

- Recipes are matched by slug, and their builds are replaced.
- Inventory items are matched by name and only ever created. A manager's par, on hand, location and vendor are never overwritten.
- Drinks the doc lists without a written spec aren't added. `menu:convert` lists them. Write the spec in the doc and they come in with the next convert.
- Recipes and items from the old sample data (`sample-` slugs, `Sample ` names) are removed.
- At the end, the seed lists any recipe line it couldn't match to an inventory item by name, so you can fix the names.

### Which build is shown

A cocktail's **service** build is the default everywhere: the Book card, the meta strip (glass, ice, garnish, style), the pour volume and the printed spec card. The recipe page always opens on Service, with Draft and "Full build (from scratch)" one tap away. The API decides this as `Recipe.defaultBuild` (the service build if there is one, otherwise the first build), and the web app uses it rather than picking builds itself. Call classics show their only build; batches and preps open on their first size. Search still matches ingredients in every build.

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
- There's no public sign-up. Staff are added in the app (Account → Staff) with a temporary password, and the new person must choose their own on first sign-in.
- Deactivating someone ends all of their sessions.
- Forgot your password? "Forgot your password?" on Sign in emails a link that works once, for 30 minutes. Using it signs that person out everywhere.
  - The page answers the same whether or not the email has an account, so it can't reveal who works here.
  - Each address gets at most 3 reset emails an hour. Deactivated people get none.
  - In development, emails are written to `api/tmp/mails/<address>` instead of being sent. Open the file to get the link.
- `/graphql` only accepts JSON `POST`s.

## Staff roles

From lowest to highest: **Bartender**, **Head bartender**, **Beverage director**, **Owner**, **Admin**. Each role can do everything the roles below it can.

| Can… | Bartender | Head bartender | Beverage director | Owner | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Read the Book, run counts, log batches | ✓ | ✓ | ✓ | ✓ | ✓ |
| Add, edit and retire recipes; edit inventory | | ✓ | ✓ | ✓ | ✓ |
| Add, change and deactivate bartenders | | ✓ | ✓ | ✓ | ✓ |
| …head bartenders | | | ✓ | ✓ | ✓ |
| …beverage directors and owners | | | | ✓ | ✓ |
| …admins | | | | | ✓ |

- You can only add or change people below you. Owners and admins can also manage their own level.
- Nobody can change their own role or deactivate themselves.
- There must always be at least one active owner.
- In the code, `access: :manager` and `isManager` mean head bartender and up (`User::MANAGER_ROLES`).

### The first account

On a new server there's nobody to sign in as yet. Create the first account from the command line:

```bash
cd api
bin/rails staff:create EMAIL=you@example.com NAME="Your Name"   # ROLE=admin by default
```

It prints a temporary password, and you choose your own on first sign-in. Add everyone else in the app.

## Going live

Password reset emails need these set on the server:

| Variable | What it is |
|---|---|
| `WEB_URL` | The web app's address, e.g. `https://book.barnovela.com`, with no trailing slash. Reset links point here. |
| `MAIL_FROM` | Who emails come from, e.g. `Bar Novela <no-reply@barnovela.com>`. |
| `SMTP_ADDRESS`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | From your email provider. `SMTP_PORT` defaults to 587. |

Emails go through the background queue, so Solid Queue has to be running (`SOLID_QUEUE_IN_PUMA=1` runs it inside the web server).

## Counts

- Only one count can be open per location. A full count blocks every location, and a location count blocks a full count.
- Starting a count for a location that already has one open resumes it, whoever started it.
- Entries save as you go, with retries if the connection drops. Submit stays blocked until every save has landed.
- Submitting writes each counted quantity to on hand in one transaction. Uncounted items keep their current number.
