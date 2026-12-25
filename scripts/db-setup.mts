import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { seedBaseline } from "../src/db/seed";
import type { Db } from "../src/db/types";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL first. Local development does not need this script.");
  process.exit(1);
}
const client = postgres(url, { max: 1, onnotice: () => {} });
const db = drizzle(client, { schema });
await migrate(db, { migrationsFolder: "drizzle" });
const added = await seedBaseline(db as unknown as Db, { horizonDays: 540 });
console.log(`Database ready. Added ${added} orders of sales history.`);
await client.end();
