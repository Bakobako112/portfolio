import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { getDb } from "@/db/client";
import { provisionWorkspace } from "./provision";
import { isUuid, WORKSPACE_COOKIE } from "./workspace-cookie";

// connection() so prefetching doesn't create workspaces
export const getWorkspace = cache(async () => {
  await connection();
  const id = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  if (!isUuid(id)) throw new Error("Missing workspace cookie. Is src/proxy.ts running?");
  const db = await getDb();
  await provisionWorkspace(db, id);
  return { db, workspaceId: id };
});
