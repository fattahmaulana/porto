import { NextResponse } from "next/server";

import {
  checkPassword,
  createSession,
  isAuthConfigured,
  isSameOrigin,
} from "@/lib/auth";

// Batas percobaan per alamat IP. Hitungan ini berlaku per instance server.
const WINDOW = 10 * 60 * 1000;
const MAX_TRIES = 8;
const tries = new Map<string, { count: number; reset: number }>();

export async function POST(request: Request) {
  if (!isSameOrigin(request))
    return NextResponse.json({ error: "Permintaan ditolak." }, { status: 403 });
  if (!isAuthConfigured())
    return NextResponse.json(
      { error: "ADMIN_PASSWORD belum diatur." },
      { status: 503 }
    );

  const ip = request.headers.get("x-real-ip") ?? "local";
  const now = Date.now();
  for (const [key, value] of tries) if (value.reset < now) tries.delete(key);
  const entry = tries.get(ip) ?? { count: 0, reset: now + WINDOW };
  if (entry.count >= MAX_TRIES)
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Coba lagi 10 menit lagi." },
      { status: 429 }
    );

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!checkPassword(password)) {
    tries.set(ip, { ...entry, count: entry.count + 1 });
    await new Promise((resolve) => setTimeout(resolve, 600));
    return NextResponse.json({ error: "Kata sandi salah." }, { status: 401 });
  }

  tries.delete(ip);
  await createSession();
  return NextResponse.json({ ok: true });
}
