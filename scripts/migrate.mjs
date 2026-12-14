// Creates / updates the Peak Me tables. Runs automatically before `next build`
// (so every Vercel deploy keeps the Neon schema up to date) and via `npm run db:migrate`.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// Load .env / .env.local for local runs (Vercel injects env vars itself)
for (const f of [".env", ".env.local"]) {
  const p = path.join(root, f);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL not set - skipping database migration.");
  process.exit(0);
}

const schema = readFileSync(path.join(root, "db", "schema.sql"), "utf8");

try {
  if (url.includes("neon.tech")) {
    // Neon's HTTP driver runs one statement per query, so split the file.
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    const statements = schema
      .replace(/--[^\n]*/g, "") // strip comments (the schema has no "--" inside strings)
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const st of statements) await sql.query(st);
  } else {
    const { default: pg } = await import("pg");
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    await client.query(schema);
    await client.end();
  }
  console.log("[migrate] Database schema is up to date.");
} catch (err) {
  console.error("[migrate] Migration failed:", err.message);
  process.exit(1);
}
