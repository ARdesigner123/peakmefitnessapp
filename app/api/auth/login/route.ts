import bcrypt from "bcryptjs";
import { sql } from "@/lib/db";
import { body, createSession, handler, HttpError, str } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  const b = await body(req);
  const email = str(b.email, 200)?.toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  if (!email || !password) throw new HttpError(400, "Enter your email and password.");

  const [user] = await sql<{ id: number; password_hash: string; onboarded: boolean }>`
    SELECT id, password_hash, onboarded FROM users WHERE email = ${email}`;
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, "Wrong email or password.");
  }
  await createSession(user.id);
  return { ok: true, onboarded: user.onboarded };
});
