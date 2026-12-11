# Persona

a fun way to track and visualize how I spend my time and how that contributes towards different aspects of my skills. inspired by persona 5. MVP concept and not deployed for use yet.

A personal, single-user life dashboard in the style of Persona 5: each day has
three slots, each slot takes one activity, and activities raise five social
stats.

Built with Next.js (App Router, TypeScript, Tailwind) and Postgres through
Drizzle ORM.

## Screenshots

**Today**: the day's three slots, with the current one marked _Now_.

![The Today screen with Morning and Afternoon logged and Evening empty](docs/screenshots/today.png)

**Logging an activity**: pick what filled a slot, grouped by the stat it raises.

![The activity picker open for the Evening slot](docs/screenshots/log-activity.png)

**Calendar**: each day's slots coloured by the stat they raised.

![The Calendar screen for December 2026](docs/screenshots/calendar.png)

**Stats**: totals and ranks for the five stats, with the leading one up front.

![The Stats screen with a radar chart and a note for each stat](docs/screenshots/stats.png)

**Settings**: add, edit and archive activities.

![The Settings screen listing activities by stat](docs/screenshots/settings.png)

**Login**: a single passphrase guards every page.

![The login page](docs/screenshots/login.png)

## Prerequisites

- Node.js 24
- Docker, for the local Postgres (or any Postgres you can point a URL at)

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create your environment file and fill it in:

   ```sh
   cp .env.example .env
   ```

   | Variable            | Purpose                                                          |
   | ------------------- | ---------------------------------------------------------------- |
   | `DATABASE_URL`      | Postgres database the app, migrations and seed use               |
   | `TEST_DATABASE_URL` | Postgres database the tests use; must differ from `DATABASE_URL` |
   | `PASSPHRASE`        | The passphrase you type on the login page                        |
   | `SESSION_SECRET`    | Key that signs the session cookie (`openssl rand -base64 32`)    |

   The example values for the two database URLs match the local Postgres
   below. Set your own `PASSPHRASE` and `SESSION_SECRET`.

3. Start Postgres:

   ```sh
   npm run db:up
   ```

   This starts Postgres 17 on port 5432 with two databases: `persona_dev` for
   development and `persona_test` for the tests. Stop it with
   `docker compose down`; add `-v` to delete its data as well.

4. Create the schema by running the migrations:

   ```sh
   npm run db:migrate
   ```

5. Seed the default activities:

   ```sh
   npm run db:seed
   ```

   The seed only fills an empty database, so it is safe to run again.

## Running the app

```sh
npm run dev
```

Open <http://localhost:3000> and enter your passphrase. Every page redirects
to the login page until you do.

## Tests

```sh
npm test
```

Tests of the pure rules in `src/rules`, and of the screens' pure helpers in
`src/app`, need no database. The rest run the
application layer against the real Postgres database at `TEST_DATABASE_URL`. The test run applies any pending migrations to it first,
and each test empties the tables before it runs, which is why it must be a
separate database.

Run one file with `npx vitest run src/application/list-activities.test.ts`, or
watch with `npm run test:watch`.

## Other commands

| Command               | What it does                                             |
| --------------------- | -------------------------------------------------------- |
| `npm run typecheck`   | Type-checks the project                                  |
| `npm run lint`        | Lints the project                                        |
| `npm run build`       | Builds for production                                    |
| `npm run db:generate` | Generates a migration after a change to the schema       |

## Changing the schema

Edit `src/db/schema.ts`, run `npm run db:generate -- --name describe_the_change`,
review the SQL it writes to `drizzle/`, then run `npm run db:migrate`.

## Look

The Persona 5 look is an original recreation in CSS and SVG. Nothing in the
repository comes from the game: no sprites, character art, fonts, textures or
audio. The fonts (Anton, Abril Fatface, Bangers, Special Elite and Barlow
Condensed) are freely licensed and self-hosted by `next/font` at build time;
see `src/app/fonts.ts`. Each stat's accent colour is set once, in
`src/app/stat-colours.ts`.

## Layout

| Path              | What lives there                                                   |
| ----------------- | ------------------------------------------------------------------ |
| `src/app`         | Screens (Next.js routes)                                           |
| `src/application` | The application layer: the commands and queries the screens call   |
| `src/auth`        | The auth gate: passphrase check, signed session cookie, actions    |
| `src/db`          | Drizzle schema, database client and seed                           |
| `src/domain`      | Fixed domain values: the five stats, the three slots, the activity icons |
| `src/rules`       | Pure rules: the day and slot of a timestamp, the rank of a total   |
| `src/config.ts`   | Tunable values: rank thresholds, default and maximum points, slot hours, zone |
| `src/proxy.ts`    | Redirects requests without a session to the login page             |
| `drizzle`         | Generated SQL migrations                                           |
