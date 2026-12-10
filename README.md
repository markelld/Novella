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

Reference photos are the one exception to the ladder: **bartenders, head bartenders, owners and admins** add, replace and remove them, and **beverage directors** don't (`User::PHOTO_ROLES`, `access: :photos`).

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

## Deploying (Render)

Production is one Docker image (`Dockerfile`): Rails serves the API and the built web app from one address, with one Postgres database. Background jobs (password emails) run inside the web server. `render.yaml` describes the whole setup.

### First deploy

1. Push this repo to GitHub.
2. In Render: **New → Blueprint**, pick the repo. It creates the `bar-novela` web service and the `bar-novela-db` database (Ohio; change `region` in `render.yaml` first if the bar is elsewhere).
3. Fill in the variables it asks for:

   | Variable | What it is |
   |---|---|
   | `MAIL_FROM` | Who emails come from, e.g. `Bar Novela <no-reply@barnovela.com>`. |
   | `SMTP_ADDRESS`, `SMTP_USERNAME`, `SMTP_PASSWORD` | From your email provider (Postmark, Resend, …). Port is 587 unless you set `SMTP_PORT`. |
   | `WEB_URL` | Leave blank until you add your own domain, then set it, e.g. `https://book.barnovela.com` (no trailing slash). Reset links point here. |

   | `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Where recipe photos are stored. See [Recipe photos](#recipe-photos). |

   `DATABASE_URL` and `SECRET_KEY_BASE` are filled in automatically.
4. The first boot creates the tables and loads the menu (`db:prepare`). Every later deploy just runs new migrations.
5. Make your account from the service's **Shell** tab:

   ```bash
   bin/rails staff:create EMAIL=you@example.com NAME="Your Name"
   ```

   Sign in with the temporary password it prints, choose your own, then add everyone else in the app.

Each push to `main` deploys again. To reload the menu after `docs/build-sheet.md` changes, commit the new `menu.json` (`bin/rails menu:convert`), let it deploy, then run `bin/rails db:seed` in the Shell.

### Recipe photos

Photos are stored in Cloudflare R2, because files saved on the Render server are wiped at every deploy. R2 is free up to 10 GB, with no bandwidth fees.

1. Make a Cloudflare account, open **R2 Object Storage**, and create a bucket (e.g. `bar-novela-photos`). Leave it private: the app serves photos itself.
2. On the R2 overview page, copy the **S3 API** endpoint, `https://<account id>.r2.cloudflarestorage.com`, without the bucket name on the end. That's `R2_ENDPOINT`. The bucket name is `R2_BUCKET`.
3. **Manage API tokens → Create API token**, with **Object Read & Write** permission on that bucket only. Copy the Access Key ID and Secret Access Key into `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. Cloudflare only shows the secret once.

In development, photos are saved in `api/storage/` instead.

### Custom domain

Add it under the web service's **Settings → Custom Domains**, point your DNS where Render says, then set `WEB_URL` to it.

### Trying the production image locally

```bash
docker build -t bar-novela .
docker run -p 3001:3000 -e DATABASE_URL=postgres://you@host.docker.internal:5432/novela_dockertest \
  -e SECRET_KEY_BASE=$(openssl rand -hex 64) bar-novela
```

## Reference photos

Each cocktail can have one reference photo, shown on its recipe page so everyone knows how the drink should look going out.

- Bartenders, head bartenders, owners and admins add, replace and remove it from the recipe page (not beverage directors; see [Staff roles](#staff-roles)). Everyone sees it, including public visitors.
- The browser shrinks the photo to a JPEG of at most 1600 px before uploading, which also drops the camera's metadata (location included). It goes up as base64 in the `setRecipePhoto` mutation, so `/graphql` stays JSON-only.
- The API takes JPEG, PNG or WebP, up to 5 MB. Rails serves photos at `/rails/active_storage/...` with a long cache; the storage bucket stays private.

## Counts

- Only one count can be open per location. A full count blocks every location, and a location count blocks a full count.
- Starting a count for a location that already has one open resumes it, whoever started it.
- Entries save as you go, with retries if the connection drops. Submit stays blocked until every save has landed.
- A count opens on a list of its items, filtered by division (category) and To count / Counted, with search. Tap any item to count it; **Save & next** moves to the next uncounted item in the same division.
- An open count can be deleted (**Delete this count**, under it on the Count screen, or under the count's item list) by whoever started it or a head bartender and up. Nothing it entered reaches stock. Submitted counts can't be deleted, since they've already changed stock.
- Submitting writes each counted quantity to on hand in one transaction. Uncounted items keep their current number.
