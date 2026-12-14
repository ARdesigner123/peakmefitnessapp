import { clearSession, handler } from "@/lib/auth";

export const POST = handler(async () => {
  await clearSession();
  return { ok: true };
});
