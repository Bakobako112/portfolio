# Portfolio

**Live site: https://portfolio-alpha-nine-pv42drqheg.vercel.app**

A personal site and three working apps, in one Next.js project. The apps run a small, fictional kite shop and share a Postgres database, so an order placed in one shows up in the others.

| App | What it is | Worth reading |
| --- | --- | --- |
| **Updraft** `/apps/updraft` | Online store: wind-speed filter, cart, live stock, test checkout | `src/features/store/orders.ts` |
| **Windsock** `/apps/windsock` | Sales dashboard with an analyst you can ask questions | `src/features/metrics/query.ts`, `src/features/analyst/claude.ts` |
| **Groundcrew** `/apps/groundcrew` | Kanban board where finishing a restock card puts stock back on sale | `src/features/board/board.ts` |

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle, Postgres and the Claude API.

## Run it

```bash
npm install
npm run dev
```

Nothing else is needed. Without `DATABASE_URL`, Postgres runs inside the Node process and fills itself with sales history. It lives in memory, so restarting the server resets it.

## Make it yours

1. Fill in `src/site.config.ts`: name, headline, about text, email and links.
2. Set `repo` in the same file to your GitHub URL, and the case studies will link to the code.
3. Read `src/lib/case-studies.ts` and put the decisions in your own words.

## Turn on Claude

Copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY`. The analyst then uses Claude instead of keyword matching. Each question costs money, so there is a limit of 20 a day per visitor and 200 a day for the site (`ANALYST_DAILY_LIMIT`). Set a spend limit in the Claude Console as well.

The default model, Claude Opus 5.6, needs an account with 30-day data retention. `ANALYST_MODEL` changes the model.

`npm run eval` asks Claude the questions in `src/features/analyst/evals.ts` and checks which queries it runs.

## Deploy to Vercel

1. Import the repository in Vercel and deploy.
2. In the project's Storage tab, add a Neon Postgres database and connect it to the project. This sets `DATABASE_URL`.
3. Redeploy. The build creates the tables and fills in the sales history (see `vercel.json`).
4. Optional: add `ANTHROPIC_API_KEY` in Settings, Environment Variables, and redeploy to turn on the live analyst.

Without a database the site still works, but each server instance keeps its own copy of the data, so visitors can see it reset.

Each deploy adds sales up to about 18 months ahead. They stay hidden until their day comes, so deploy at least once a year to keep the charts full.

## Tests

```bash
npm test               # business logic, on in-process Postgres
npm run build && npm run test:e2e
```

Set `TEST_DATABASE_URL` to run the first set on a real server, which is where the overselling and double-submit tests matter most. CI does both.
