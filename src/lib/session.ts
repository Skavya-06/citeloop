import { cookies } from "next/headers";
import { randomUUID } from "crypto";

export const SESSION_COOKIE = "citeloop_sid";

export async function getOrCreateSession(): Promise<string> {
  const store = await cookies();
  let sid = store.get(SESSION_COOKIE)?.value;
  if (!sid) {
    sid = randomUUID();
    store.set(SESSION_COOKIE, sid, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 180,
    });
  }
  return sid;
}
