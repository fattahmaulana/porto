"use client";

import { useEffect, useState } from "react";
import {
  IoAdd,
  IoArrowDown,
  IoArrowUp,
  IoCreateOutline,
  IoTrashOutline,
} from "react-icons/io5";

import type { Profile, Skill } from "@/lib/profile";
import { TECH_ICONS, type Project } from "@/lib/projects";
import type { Snapshot, StorageMode } from "@/lib/storage";
import { cn } from "@/lib/utils";

import { AboutPanel } from "./about-panel";
import { ProjectEditor } from "./project-editor";
import { ProjectImage } from "./project-image";
import { SkillsPanel } from "./skills-panel";
import { ghostButton, iconButton, primaryButton } from "./styles";

// Vercel menolak isi permintaan di atas 4,5 MB.
const MAX_BODY = 4_300_000;

const emptyProject = (): Project => ({
  id: crypto.randomUUID(),
  title: "",
  des: "",
  img: "",
  iconLists: [],
  link: "",
  sourceCode: "",
});

const TABS = [
  { id: "projects", label: "Proyek" },
  { id: "about", label: "About Me" },
  { id: "skills", label: "Tech Stack" },
] as const;

/** Ikon bawaan ditambah ikon unggahan yang sudah dipakai. */
const iconOptions = (projects: Project[], profile: Profile): Skill[] => {
  const options = new Map<string, Skill>(
    [...TECH_ICONS, ...profile.skills].map((icon) => [icon.src, icon]),
  );
  for (const src of projects.flatMap((project) => project.iconLists))
    if (!options.has(src)) options.set(src, { name: "Ikon unggahan", src });
  return [...options.values()];
};

type Notice = { kind: "ok" | "error"; text: string };

export const Dashboard = ({
  initial,
  mode,
}: {
  initial: Snapshot;
  mode: StorageMode;
}) => {
  const [saved, setSaved] = useState(initial);
  const [projects, setProjects] = useState(initial.projects);
  const [profile, setProfile] = useState(initial.profile);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("projects");
  const [images, setImages] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{
    project: Project;
    isNew: boolean;
  }>();
  const [notice, setNotice] = useState<Notice>();
  const [busy, setBusy] = useState(false);

  const dirty =
    JSON.stringify([projects, profile]) !==
    JSON.stringify([saved.projects, saved.profile]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: Project[]) => {
    setProjects(next);
    setNotice(undefined);
  };

  const changeProfile = (patch: Partial<Profile>) => {
    setProfile((current) => ({ ...current, ...patch }));
    setNotice(undefined);
  };

  const reset = () => {
    change(saved.projects);
    setProfile(saved.profile);
  };

  const move = (index: number, step: -1 | 1) => {
    const next = [...projects];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    change(next);
  };

  const remove = (project: Project) => {
    if (!window.confirm(`Hapus "${project.title}" dari daftar?`)) return;
    change(projects.filter((item) => item.id !== project.id));
  };

  const publish = async () => {
    const filesOf = (list: Project[], skills: Skill[]) => [
      ...list.flatMap((project) => [project.img, ...project.iconLists]),
      ...skills.map((skill) => skill.src),
    ];
    const alreadySaved = new Set(filesOf(saved.projects, saved.profile.skills));
    const newImages = Object.fromEntries(
      filesOf(projects, profile.skills)
        .filter((file) => images[file] && !alreadySaved.has(file))
        .map((file) => [file, images[file].split(",")[1]]),
    );
    const body = JSON.stringify({
      projects,
      profile,
      images: newImages,
      version: saved.version,
    });
    if (new Blob([body]).size > MAX_BODY)
      return setNotice({
        kind: "error",
        text: "Gambar baru terlalu banyak untuk sekali terbit. Terbitkan sebagian dulu.",
      });

    setBusy(true);
    setNotice(undefined);
    try {
      const response = await fetch("/api/admin/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result) {
        setSaved(result);
        setProjects(result.projects);
        setProfile(result.profile);
        setNotice({
          kind: "ok",
          text:
            mode === "github"
              ? "Tersimpan di GitHub. Situs diperbarui setelah deploy Vercel selesai, biasanya 1 sampai 3 menit."
              : "Tersimpan di folder proyek.",
        });
      } else {
        setNotice({
          kind: "error",
          text: result?.error ?? "Gagal menyimpan. Coba lagi.",
        });
      }
    } catch {
      setNotice({
        kind: "error",
        text: "Tidak ada koneksi. Perubahan Anda masih ada di halaman ini.",
      });
    }
    setBusy(false);
  };

  const logout = async () => {
    if (dirty && !window.confirm("Perubahan belum diterbitkan. Tetap keluar?"))
      return;
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    reset();
    setTimeout(() => window.location.reload());
  };

  return (
    <main className="min-h-screen bg-black pb-36 bg-grid-white/[0.03]">
      <header className="border-b border-white/[0.1] bg-black">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <p className="font-skill text-2xl uppercase">Admin</p>
          <div className="flex gap-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className={ghostButton}
            >
              Lihat situs
            </a>
            <button type="button" onClick={logout} className={ghostButton}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5">
        {mode === "unconfigured" && (
          <p className="mt-6 rounded-2xl border border-amber-400/30 bg-[#1c1504] p-4 text-sm text-amber-100">
            Admin belum bisa menyimpan. Isi <code>GITHUB_TOKEN</code> di
            Environment Variables Vercel, lalu deploy ulang.
          </p>
        )}

        <nav
          aria-label="Bagian"
          className="mt-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl border border-white/[0.1] bg-[#0b0b0b] p-1"
        >
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => setTab(id)}
              className={cn(
                "min-h-11 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple",
                tab === id
                  ? "bg-white/[0.12] text-white"
                  : "text-white-200 hover:text-white",
              )}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === "about" && (
          <AboutPanel profile={profile} onChange={changeProfile} />
        )}
        {tab === "skills" && (
          <SkillsPanel
            skills={profile.skills}
            options={iconOptions(projects, profile)}
            pendingImages={images}
            onChange={(skills) => changeProfile({ skills })}
            onUpload={(url, dataUrl) =>
              setImages((current) => ({ ...current, [url]: dataUrl }))
            }
          />
        )}

        <div hidden={tab !== "projects"}>
          <div className="flex flex-wrap items-end justify-between gap-4 py-8 sm:py-10">
            <div>
              <h1 className="text-3xl font-bold md:text-4xl">Proyek</h1>
              <p className="mt-1 text-white-200">
                {projects.length} proyek. Urutan di sini sama dengan urutan di
                situs.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditing({ project: emptyProject(), isNew: true })
              }
              className={primaryButton}
            >
              <IoAdd size={20} /> Tambah proyek
            </button>
          </div>

          {projects.length === 0 && (
            <p className="rounded-3xl border border-dashed border-white/[0.2] bg-black p-12 text-center text-white-200">
              Belum ada proyek. Klik Tambah proyek untuk mulai.
            </p>
          )}

          <ul className="space-y-4">
            {projects.map((project, index) => (
              <li
                key={project.id}
                className="flex flex-col gap-4 rounded-3xl border border-white/[0.1] bg-[#0b0b0b] p-4 transition hover:border-white/[0.25] sm:flex-row sm:items-center"
              >
                <ProjectImage
                  src={images[project.img] ?? project.img}
                  className="aspect-video w-full shrink-0 sm:w-44"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold sm:text-lg">{project.title}</h2>
                  <p className="line-clamp-2 text-sm text-[#c1c2d3]">
                    {project.des}
                  </p>
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-1 block truncate text-sm text-purple hover:underline"
                  >
                    {project.link.replace(/^https?:\/\//, "")}
                  </a>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className={iconButton}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`Naikkan ${project.title}`}
                  >
                    <IoArrowUp />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={index === projects.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`Turunkan ${project.title}`}
                  >
                    <IoArrowDown />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    onClick={() => setEditing({ project, isNew: false })}
                    aria-label={`Ubah ${project.title}`}
                  >
                    <IoCreateOutline size={18} />
                  </button>
                  <button
                    type="button"
                    className={cn(
                      iconButton,
                      "hover:border-red-400 hover:text-red-400",
                    )}
                    onClick={() => remove(project)}
                    aria-label={`Hapus ${project.title}`}
                  >
                    <IoTrashOutline size={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {(dirty || notice) && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.15] bg-black/95">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
            <p
              role="status"
              className={cn(
                "min-w-0 flex-1 basis-64 text-sm",
                notice?.kind === "error" ? "text-red-400" : "text-white",
              )}
            >
              {notice?.text ?? "Ada perubahan yang belum diterbitkan."}
            </p>
            {dirty && (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Buang semua perubahan?")) reset();
                  }}
                  className={ghostButton}
                >
                  Buang
                </button>
                <button
                  type="button"
                  disabled={busy || mode === "unconfigured"}
                  onClick={publish}
                  className={primaryButton}
                >
                  {busy ? "Menerbitkan..." : "Terbitkan"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {editing && (
        <ProjectEditor
          {...editing}
          icons={iconOptions(projects, profile)}
          pendingImages={images}
          onClose={() => setEditing(undefined)}
          onSave={(project, newImage) => {
            if (newImage)
              setImages((current) => ({
                ...current,
                [newImage.url]: newImage.dataUrl,
              }));
            change(
              editing.isNew
                ? [project, ...projects]
                : projects.map((item) =>
                    item.id === project.id ? project : item,
                  ),
            );
            setEditing(undefined);
          }}
        />
      )}
    </main>
  );
};
