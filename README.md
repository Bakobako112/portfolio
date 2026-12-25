# Portfolio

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

1. Import the repository in Vercel.
2. Add a Postgres database (Neon, from Vercel's Storage tab) so that `DATABASE_URL` is set. Without one the site still works, but each server instance has its own data and visitors can see it reset.
3. Create the tables and sales history once, from your computer:

   ```bash
   DATABASE_URL="postgres://..." npm run db:setup
   ```

   This adds about 18 months of future sales, which stay hidden until their day comes. Run it again before they run out.
4. Add `ANTHROPIC_API_KEY` if you want the live analyst.

## Tests

```bash
npm test               # business logic, on in-process Postgres
npm run build && npm run test:e2e
```

Set `TEST_DATABASE_URL` to run the first set on a real server, which is where the overselling and double-submit tests matter most. CI does both.
