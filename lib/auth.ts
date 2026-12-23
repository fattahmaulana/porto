import "server-only";

import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "porto_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 hari
export const MIN_PASSWORD = 10;

let cached: { password: string; key: Buffer } | null = null;

/** Kunci sesi berasal dari kata sandi. Ganti kata sandi = semua sesi keluar. */
function sessionKey(): Buffer | null {
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < MIN_PASSWORD) return null;
  if (cached?.password !== password)
    cached = { password, key: scryptSync(password, "porto-admin-session", 32) };
  return cached.key;
}

const sign = (key: Buffer, value: string) =>
  createHmac("sha256", key).update(value).digest();

export const isAuthConfigured = () => sessionKey() !== null;

export function checkPassword(input: string): boolean {
  const key = sessionKey();
  if (!key) return false;
  return timingSafeEqual(
    sign(key, input),
    sign(key, process.env.ADMIN_PASSWORD as string)
  );
}

export async function createSession() {
  const key = sessionKey();
  if (!key) throw new Error("ADMIN_PASSWORD belum diatur.");
  const expires = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(
    COOKIE,
    `${expires}.${sign(key, expires).toString("hex")}`,
    {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: MAX_AGE,
    }
  );
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function isLoggedIn(): Promise<boolean> {
  const key = sessionKey();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!key || !token) return false;

  const [expires, signature = ""] = token.split(".");
  if (!/^\d+$/.test(expires) || !/^[\da-f]{64}$/.test(signature)) return false;
  if (!timingSafeEqual(Buffer.from(signature, "hex"), sign(key, expires)))
    return false;
  return Number(expires) > Date.now();
}

/** Menolak permintaan yang dikirim dari situs lain. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
