import "server-only";
import { neon } from "@neondatabase/serverless";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Runner = (text: string, params: unknown[]) => Promise<Row[]>;

let runner: Runner | null = null;

function getRunner(): Runner {
  if (runner) return runner;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add your Neon connection string to the environment.");

  if (url.includes("neon.tech")) {
    // Neon serverless HTTP driver - ideal for Vercel functions
    const neonSql = neon(url);
    runner = (text, params) => neonSql.query(text, params) as Promise<Row[]>;
  } else {
    // Plain Postgres (e.g. a local database during development)
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool } = require("pg") as typeof import("pg");
    const pool = new Pool({ connectionString: url });
    runner = async (text, params) => (await pool.query(text, params)).rows;
  }
  return runner;
}

/**
 * Tagged-template query helper. Values become bound parameters ($1, $2...),
 * so it is safe from SQL injection:
 *   const rows = await sql`SELECT * FROM users WHERE id = ${id}`;
 */
export async function sql<T = Row>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T[]> {
  let text = strings[0];
  for (let i = 1; i < strings.length; i++) text += `$${i}` + strings[i];
  return (await getRunner()(text, values)) as T[];
}
