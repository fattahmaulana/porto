export type Project = {
  id: string;
  title: string;
  des: string;
  img: string;
  iconLists: string[];
  /** Tujuan tombol "Visit" pada kartu. */
  link: string;
  /** Tujuan tulisan "View" pada kartu. */
  sourceCode: string;
};

/**
 * Pilihan ikon teknologi di halaman admin.
 * Untuk menambah ikon: simpan file SVG di folder public, lalu daftarkan di sini.
 */
export const TECH_ICONS = [
  { name: "Next.js", src: "/next.svg" },
  { name: "React", src: "/re.svg" },
  { name: "TypeScript", src: "/ts.svg" },
  { name: "Tailwind CSS", src: "/tail.svg" },
  { name: "Three.js", src: "/three.svg" },
  { name: "Laravel", src: "/laravel.svg" },
  { name: "PHP", src: "/php.svg" },
  { name: "MySQL", src: "/mysql.svg" },
  { name: "Java", src: "/java.svg" },
  { name: "Flutter", src: "/flutter.svg" },
  { name: "Appwrite", src: "/app.svg" },
  { name: "GitHub", src: "/git.svg" },
  { name: "Photoshop", src: "/photoshop.svg" },
  { name: "Illustrator", src: "/illustrator.svg" },
  { name: "Blender", src: "/blender.svg" },
  { name: "Behance", src: "/behance.svg" },
] as const;

/** Ikon bawaan, atau ikon PNG yang diunggah lewat admin. */
export const isAllowedIcon = (src: unknown): src is string =>
  typeof src === "string" &&
  (TECH_ICONS.some((icon) => icon.src === src) ||
    /^\/uploads\/[\w-]{1,80}\.png$/.test(src));

export const LIMITS = { title: 80, des: 220, icons: 5, projects: 100 } as const;

export const UPLOAD_PREFIX = "/uploads/";

/** Menerima alamat http/https saja, supaya skema seperti javascript: tertolak. */
export function normalizeUrl(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

type ParseResult =
  | { ok: true; projects: Project[] }
  | { ok: false; error: string };

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Memeriksa daftar proyek. Dipakai di server sebelum data disimpan. */
export function parseProjects(input: unknown): ParseResult {
  if (!Array.isArray(input)) return { ok: false, error: "Format data salah." };
  if (input.length > LIMITS.projects)
    return { ok: false, error: `Maksimal ${LIMITS.projects} proyek.` };

  const seen = new Set<string>();
  const projects: Project[] = [];

  for (const [index, item] of input.entries()) {
    const row = (item ?? {}) as Record<string, unknown>;
    const id = text(row.id);
    const title = text(row.title);
    const des = text(row.des);
    const img = text(row.img);
    const label = title || `Proyek nomor ${index + 1}`;
    const fail = (error: string): ParseResult => ({
      ok: false,
      error: `${label}: ${error}`,
    });

    if (!/^[\w-]{1,64}$/.test(id) || seen.has(id)) return fail("ID tidak sah.");
    seen.add(id);

    if (!title || title.length > LIMITS.title)
      return fail(`isi judul, maksimal ${LIMITS.title} huruf.`);
    if (!des || des.length > LIMITS.des)
      return fail(`isi deskripsi, maksimal ${LIMITS.des} huruf.`);
    if (!/^\/[^/\\][^\\]*\.(png|jpe?g|webp)$/i.test(img) || img.includes(".."))
      return fail("pilih gambar.");

    const link = normalizeUrl(text(row.link));
    if (!link) return fail("link proyek tidak sah.");
    const rawSource = text(row.sourceCode);
    const sourceCode = rawSource ? normalizeUrl(rawSource) : link;
    if (!sourceCode) return fail("link kedua tidak sah.");

    const icons = Array.isArray(row.iconLists) ? row.iconLists : [];
    if (
      icons.length > LIMITS.icons ||
      !icons.every(isAllowedIcon)
    )
      return fail(`pilih maksimal ${LIMITS.icons} ikon dari daftar.`);

    projects.push({
      id,
      title,
      des,
      img,
      iconLists: [...new Set(icons as string[])],
      link,
      sourceCode,
    });
  }

  return { ok: true, projects };
}
