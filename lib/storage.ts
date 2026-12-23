import "server-only";

import { createHash } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Profile } from "./profile";
import { UPLOAD_PREFIX, type Project } from "./projects";

/**
 * Penyimpanan tanpa database.
 * - Di Vercel: data disimpan sebagai commit di repo GitHub proyek ini.
 *   Vercel lalu membangun ulang situs secara otomatis.
 * - Di komputer sendiri: data ditulis langsung ke folder proyek.
 */

const PROJECTS_FILE = "data/projects.json";
const PROFILE_FILE = "data/profile.json";

export type StorageMode = "github" | "local" | "unconfigured";
export type Content = { projects: Project[]; profile: Profile };
export type Snapshot = Content & { version: string };
export type NewImage = { url: string; bytes: Buffer };

export class ConflictError extends Error {}
export class StorageError extends Error {}

const github = {
  token: process.env.GITHUB_TOKEN ?? "",
  repo:
    process.env.GITHUB_REPO ||
    (process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
      ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
      : ""),
  branch:
    process.env.GITHUB_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || "main",
};

export function storageMode(): StorageMode {
  if (github.token && github.repo) return "github";
  return process.env.VERCEL ? "unconfigured" : "local";
}

const serialize = (data: Project[] | Profile) =>
  `${JSON.stringify(data, null, 2)}\n`;

/** Semua gambar dan ikon yang dipakai situs. */
export const usedFiles = ({ projects, profile }: Content) =>
  new Set([
    ...projects.flatMap((project) => [project.img, ...project.iconLists]),
    ...profile.skills.map((skill) => skill.src),
  ]);

/** File unggahan yang tidak dipakai lagi. */
function unusedUploads(before: Content, after: Content): string[] {
  const used = usedFiles(after);
  return [...usedFiles(before)].filter(
    (file) => /^\/uploads\/[\w-]+\.(webp|jpg|png)$/.test(file) && !used.has(file)
  );
}

export async function loadContent(): Promise<Snapshot> {
  const mode = storageMode();
  if (mode === "github") return loadFromGitHub(github.branch);
  if (mode === "local") return loadFromDisk();
  const { default: projects } = await import("@/data/projects.json");
  const { default: profile } = await import("@/data/profile.json");
  return { projects, profile, version: "" };
}

export async function saveContent(
  content: Content,
  images: NewImage[],
  version: string
): Promise<Snapshot> {
  const mode = storageMode();
  if (mode === "github") return saveToGitHub(content, images, version);
  if (mode === "local") return saveToDisk(content, images, version);
  throw new StorageError("GITHUB_TOKEN belum diatur di Vercel.");
}

// ---------------------------------------------------------------- Lokal

const onDisk = (file: string) => path.join(process.cwd(), file);

async function loadFromDisk(): Promise<Snapshot> {
  const [projects, profile] = await Promise.all(
    [PROJECTS_FILE, PROFILE_FILE].map((file) => readFile(onDisk(file), "utf8"))
  );
  return {
    projects: JSON.parse(projects),
    profile: JSON.parse(profile),
    version: createHash("sha1").update(projects).update(profile).digest("hex"),
  };
}

async function saveToDisk(
  content: Content,
  images: NewImage[],
  version: string
): Promise<Snapshot> {
  const current = await loadFromDisk();
  if (current.version !== version) throw new ConflictError();

  await mkdir(onDisk(`public${UPLOAD_PREFIX}`), { recursive: true });
  for (const image of images)
    await writeFile(onDisk(`public${image.url}`), image.bytes);
  await writeFile(onDisk(PROJECTS_FILE), serialize(content.projects));
  await writeFile(onDisk(PROFILE_FILE), serialize(content.profile));
  for (const img of unusedUploads(current, content))
    await unlink(onDisk(`public${img}`)).catch(() => undefined);

  return loadFromDisk();
}

// ---------------------------------------------------------------- GitHub

async function api<T>(route: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(
    `https://api.github.com/repos/${github.repo}/${route}`,
    {
      method,
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${github.token}`,
        "Content-Type": "application/json",
        "User-Agent": "porto-admin",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }
  );
  if (response.ok) return response.json() as Promise<T>;

  console.error("GitHub", method, route, response.status, await response.text());
  if (method === "PATCH" && [409, 422].includes(response.status))
    throw new ConflictError();
  if (response.status === 401)
    throw new StorageError("GITHUB_TOKEN salah atau sudah kedaluwarsa.");
  if (response.status === 403)
    throw new StorageError(
      "GitHub menolak akses. Token butuh izin Contents: Read and write."
    );
  if (response.status === 404)
    throw new StorageError(
      `GitHub tidak menemukan data di ${github.repo}, branch ${github.branch}. Periksa akses token ke repo ini.`
    );
  throw new StorageError(`GitHub sedang bermasalah (${response.status}).`);
}

async function loadFromGitHub(ref: string): Promise<Snapshot> {
  // Kunci ke satu commit supaya kedua file selalu berasal dari versi yang sama.
  const { sha } = await api<{ sha: string }>(
    `commits/${encodeURIComponent(ref)}`
  );
  const read = async (file: string) => {
    const { content, sha: version } = await api<{ content: string; sha: string }>(
      `contents/${file}?ref=${sha}`
    );
    return {
      data: JSON.parse(Buffer.from(content, "base64").toString("utf8")),
      version,
    };
  };
  const [projects, profile] = await Promise.all([
    read(PROJECTS_FILE),
    read(PROFILE_FILE),
  ]);
  return {
    projects: projects.data,
    profile: profile.data,
    version: `${projects.version}.${profile.version}`,
  };
}

/** Semua perubahan masuk ke satu commit, jadi Vercel hanya deploy sekali. */
async function saveToGitHub(
  content: Content,
  images: NewImage[],
  version: string
): Promise<Snapshot> {
  const branch = github.branch.split("/").map(encodeURIComponent).join("/");
  const ref = await api<{ object: { sha: string } }>(`git/ref/heads/${branch}`);
  const head = ref.object.sha;

  const current = await loadFromGitHub(head);
  if (current.version !== version) throw new ConflictError();

  const commit = await api<{ tree: { sha: string } }>(`git/commits/${head}`);
  const blob = async (bytes: Buffer) =>
    (
      await api<{ sha: string }>("git/blobs", "POST", {
        content: bytes.toString("base64"),
        encoding: "base64",
      })
    ).sha;
  const entry = (file: string, sha: string | null) => ({
    path: file,
    mode: "100644",
    type: "blob",
    sha,
  });

  const projectsSha = await blob(Buffer.from(serialize(content.projects)));
  const profileSha = await blob(Buffer.from(serialize(content.profile)));
  const entries: ReturnType<typeof entry>[] = [
    entry(PROJECTS_FILE, projectsSha),
    entry(PROFILE_FILE, profileSha),
  ];
  for (const image of images)
    entries.push(entry(`public${image.url}`, await blob(image.bytes)));
  for (const img of unusedUploads(current, content)) {
    // GitHub menolak penghapusan file yang memang sudah tidak ada.
    const exists = await api(`contents/public${img}?ref=${head}`).then(
      () => true,
      () => false
    );
    if (exists) entries.push(entry(`public${img}`, null));
  }

  const tree = await api<{ sha: string }>("git/trees", "POST", {
    base_tree: commit.tree.sha,
    tree: entries,
  });
  const next = await api<{ sha: string }>("git/commits", "POST", {
    message: "Perbarui portofolio lewat admin",
    tree: tree.sha,
    parents: [head],
  });
  await api(`git/refs/heads/${branch}`, "PATCH", { sha: next.sha });

  return { ...content, version: `${projectsSha}.${profileSha}` };
}
