import bcrypt from "bcryptjs";
import { sql } from "@/lib/db";
import { body, createSession, handler, HttpError, str } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  const b = await body(req);
  const name = str(b.name, 60);
  const email = str(b.email, 200)?.toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";

  if (!name) throw new HttpError(400, "Please tell us your name.");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Please enter a valid email.");
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters.");

  const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (existing.length) throw new HttpError(409, "That email already has an account. Try logging in.");

  const hash = await bcrypt.hash(password, 10);
  const [user] = await sql<{ id: number }>`
    INSERT INTO users (name, email, password_hash) VALUES (${name}, ${email}, ${hash}) RETURNING id`;
  await createSession(user.id);
  return { ok: true };
});
