import "server-only";
import path from "node:path";
import { seedBaseline } from "./seed";
import * as schema from "./schema";
import type { Db } from "./types";

// no DATABASE_URL? run postgres in-process so it works right after npm install
async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const [{ default: postgres }, { drizzle }] = await Promise.all([
      import("postgres"), import("drizzle-orm/postgres-js"),
    ]);
    // prepared statements can break behind neon/supabase poolers
    return drizzle(postgres(url, { prepare: false, max: 5 }), { schema }) as unknown as Db;
  }

  const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
    import("@electric-sql/pglite"), import("drizzle-orm/pglite"), import("drizzle-orm/pglite/migrator"),
  ]);
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  await seedBaseline(db as unknown as Db);
  return db as unknown as Db;
}

// survives hot reload in dev
const store = globalThis as unknown as { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__db ??= connect().catch((error) => {
    store.__db = undefined;
    throw error;
  });
  return store.__db;
}
