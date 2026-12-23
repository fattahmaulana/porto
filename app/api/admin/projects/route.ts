import { NextResponse } from "next/server";

import { isLoggedIn, isSameOrigin } from "@/lib/auth";
import { parseProfile } from "@/lib/profile";
import { parseProjects } from "@/lib/projects";
import {
  ConflictError,
  saveContent,
  StorageError,
  usedFiles,
  type NewImage,
} from "@/lib/storage";

export const maxDuration = 60;

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

/** Memeriksa isi file, bukan hanya namanya. */
function imageType(bytes: Buffer): "webp" | "jpg" | "png" | null {
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (
    bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
    bytes.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return "webp";
  return null;
}

export async function PUT(request: Request) {
  if (!isSameOrigin(request)) return fail("Permintaan ditolak.", 403);
  if (!(await isLoggedIn()))
    return fail("Sesi habis. Silakan masuk lagi.", 401);

  const body = await request.json().catch(() => null);
  const parsed = parseProjects(body?.projects);
  if (!parsed.ok) return fail(parsed.error, 400);

  const parsedProfile = parseProfile(body?.profile);
  if (!parsedProfile.ok) return fail(parsedProfile.error, 400);
  const content = { projects: parsed.projects, profile: parsedProfile.profile };

  const used = usedFiles(content);
  const images: NewImage[] = [];
  for (const [url, data] of Object.entries(body?.images ?? {})) {
    if (!used.has(url)) continue;
    const match = /^\/uploads\/[\w-]{1,80}\.(webp|jpg|png)$/.exec(url);
    const bytes = Buffer.from(typeof data === "string" ? data : "", "base64");
    if (!match || imageType(bytes) !== match[1])
      return fail("File gambar tidak sah.", 400);
    images.push({ url, bytes });
  }

  try {
    return NextResponse.json(
      await saveContent(content, images, String(body?.version ?? ""))
    );
  } catch (error) {
    if (error instanceof ConflictError)
      return fail(
        "Data sudah berubah dari tab atau perangkat lain. Muat ulang halaman, lalu ulangi perubahan Anda.",
        409
      );
    if (error instanceof StorageError) return fail(error.message, 502);
    console.error(error);
    return fail("Gagal menyimpan. Coba lagi.", 500);
  }
}
