import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { seedBaseline } from "@/db/seed";
import type { Db } from "@/db/types";
import { provisionWorkspace } from "@/lib/provision";

// uses a real postgres if TEST_DATABASE_URL is set
export async function createTestDb(now?: Date): Promise<Db> {
  let db: Db;
  const url = process.env.TEST_DATABASE_URL;
  if (url) {
    const name = `test_${crypto.randomUUID().replaceAll("-", "")}`;
    const admin = postgres(url, { max: 1 });
    await admin.unsafe(`create database ${name}`);
    await admin.end();
    const target = new URL(url);
    target.pathname = `/${name}`;
    const real = drizzlePostgres(postgres(target.href, { max: 8, onnotice: () => {} }), { schema });
    await migratePostgres(real, { migrationsFolder: "drizzle" });
    db = real as unknown as Db;
  } else {
    const lite = drizzle(new PGlite(), { schema });
    await migrate(lite, { migrationsFolder: "drizzle" });
    db = lite as unknown as Db;
  }
  await seedBaseline(db, { now });
  return db;
}

export async function createWorkspace(db: Db) {
  const id = crypto.randomUUID();
  await provisionWorkspace(db, id);
  return id;
}
