import "server-only";
import { neon } from "@neondatabase/serverless";

export function database(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not configured");
  return neon(url, { fetchOptions: { cache: "no-store" } });
}

export async function query<T>(statement: string, parameters: unknown[] = []): Promise<T[]> {
  return await database().query(statement, parameters) as T[];
}
