"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FaLocationArrow } from "react-icons/fa6";
import { IoClose, IoCloudUploadOutline } from "react-icons/io5";

import type { Skill } from "@/lib/profile";
import { LIMITS, normalizeUrl, type Project } from "@/lib/projects";
import { cn } from "@/lib/utils";

import { compressImage } from "./compress-image";
import { ProjectImage } from "./project-image";
import { ghostButton, iconButton, inputClass, primaryButton } from "./styles";

type ProjectEditorProps = {
  project: Project;
  isNew: boolean;
  icons: Skill[];
  /** Gambar baru yang belum diterbitkan: alamat file ke data URL. */
  pendingImages: Record<string, string>;
  onClose: () => void;
  onSave: (project: Project, newImage?: { url: string; dataUrl: string }) => void;
};

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z\d]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "proyek";

export const ProjectEditor = ({
  project,
  isNew,
  icons,
  pendingImages,
  onClose,
  onSave,
}: ProjectEditorProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(() => ({
    ...project,
    sourceCode: project.sourceCode === project.link ? "" : project.sourceCode,
  }));
  const [image, setImage] = useState<Awaited<ReturnType<typeof compressImage>>>();
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const set = (patch: Partial<Project>) => {
    setError("");
    setDraft((current) => ({ ...current, ...patch }));
  };

  const pickImage = async (file?: File) => {
    if (!file) return;
    setReading(true);
    setError("");
    try {
      setImage(await compressImage(file));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Gambar gagal dibaca.");
    }
    setReading(false);
  };

  const toggleIcon = (src: string) =>
    set({
      iconLists: draft.iconLists.includes(src)
        ? draft.iconLists.filter((icon) => icon !== src)
        : [...draft.iconLists, src],
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const title = draft.title.trim();
    const des = draft.des.trim();
    const link = normalizeUrl(draft.link);
    const sourceCode = draft.sourceCode.trim()
      ? normalizeUrl(draft.sourceCode)
      : link;

    if (!image && !draft.img) return setError("Pilih gambar proyek.");
    if (!title) return setError("Isi judul proyek.");
    if (!des) return setError("Isi deskripsi proyek.");
    if (!link) return setError("Link proyek tidak sah. Contoh: https://github.com/nama/proyek");
    if (!sourceCode) return setError("Link kedua tidak sah.");

    const next = { ...draft, title, des, link, sourceCode };
    if (!image) return onSave(next);
    const url = `/uploads/${slug(title)}-${Date.now().toString(36)}.${image.extension}`;
    onSave({ ...next, img: url }, { url, dataUrl: image.dataUrl });
  };

  const preview = image?.dataUrl ?? pendingImages[draft.img] ?? draft.img;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="editor-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[94dvh] w-[min(64rem,calc(100vw-1.5rem))] max-w-none overflow-y-auto rounded-3xl border border-white/[0.15] bg-[#0b0b0b] p-0 text-white backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={submit} noValidate>
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.1] bg-[#0b0b0b] px-5 py-4 sm:px-8">
          <h2 id="editor-title" className="font-skill text-2xl uppercase sm:text-3xl">
            {isNew ? "Proyek baru" : "Ubah proyek"}
          </h2>
          <button type="button" onClick={onClose} className={iconButton} aria-label="Tutup">
            <IoClose size={20} />
          </button>
        </header>

        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-2">
          <div className="space-y-5">
            <label className="block text-sm font-medium">
              Judul
              <input
                value={draft.title}
                maxLength={LIMITS.title}
                onChange={(event) => set({ title: event.target.value })}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-medium">
              Deskripsi
              <textarea
                value={draft.des}
                maxLength={LIMITS.des}
                rows={3}
                onChange={(event) => set({ des: event.target.value })}
                className={cn(inputClass, "resize-y")}
              />
              <span className="text-xs font-normal text-white/60">
                {draft.des.length}/{LIMITS.des}. Kartu menampilkan dua baris pertama.
              </span>
            </label>

            <label className="block text-sm font-medium">
              Link proyek
              <input
                value={draft.link}
                inputMode="url"
                placeholder="https://"
                onChange={(event) => set({ link: event.target.value })}
                className={inputClass}
              />
              <span className="text-xs font-normal text-white/60">
                Untuk tombol Visit di atas kartu.
              </span>
            </label>

            <label className="block text-sm font-medium">
              Link kedua (opsional)
              <input
                value={draft.sourceCode}
                inputMode="url"
                placeholder="https://github.com/..."
                onChange={(event) => set({ sourceCode: event.target.value })}
                className={inputClass}
              />
              <span className="text-xs font-normal text-white/60">
                Untuk tulisan View. Kosongkan jika sama dengan link proyek.
              </span>
            </label>

            <fieldset>
              <legend className="text-sm font-medium">
                Teknologi ({draft.iconLists.length}/{LIMITS.icons})
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {icons.map((icon) => {
                  const active = draft.iconLists.includes(icon.src);
                  return (
                    <button
                      key={icon.src}
                      type="button"
                      aria-pressed={active}
                      disabled={!active && draft.iconLists.length >= LIMITS.icons}
                      onClick={() => toggleIcon(icon.src)}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-xs transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple disabled:opacity-35",
                        active
                          ? "border-purple bg-purple/15 text-white"
                          : "border-white/[0.15] text-white-200 hover:border-white/40"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pendingImages[icon.src] ?? icon.src} alt="" className="!h-4 !w-4 object-contain brightness-0 invert" />
                      {icon.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <div>
            <p className="text-sm font-medium">Gambar dan pratinjau kartu</p>
            <div className="mt-2 rounded-2xl border border-white/[0.1] bg-black p-4">
              <ProjectImage src={preview} className="aspect-[570/320] w-full" />
              <p className="mt-5 line-clamp-1 text-lg font-bold">
                {draft.title || "Judul proyek"}
              </p>
              <p className="line-clamp-2 text-sm font-light text-[#c1c2d3]">
                {draft.des || "Deskripsi singkat proyek."}
              </p>
              <div className="mt-5 flex min-h-10 items-center justify-between">
                <div className="flex">
                  {draft.iconLists.map((src, index) => (
                    <span
                      key={src}
                      style={{ transform: `translateX(-${10 * index}px)` }}
                      className="grid size-10 place-items-center rounded-full border border-white/[0.2] bg-[#121214]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pendingImages[src] ?? src} alt="" className="!h-5 !w-5 object-contain brightness-0 invert" />
                    </span>
                  ))}
                </div>
                <span className="flex items-center gap-3 text-sm font-medium text-purple">
                  View <FaLocationArrow />
                </span>
              </div>
            </div>

            <label className={cn(ghostButton, "mt-4 w-full cursor-pointer focus-within:border-purple")}>
              <IoCloudUploadOutline size={18} />
              {reading ? "Memproses gambar..." : preview ? "Ganti gambar" : "Pilih gambar"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => {
                  pickImage(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            <p className="mt-2 text-xs text-white/60">
              Rasio 16:9 paling pas. Gambar dikecilkan otomatis.
            </p>
          </div>
        </div>

        <footer className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.1] bg-[#0b0b0b] px-5 py-4 sm:px-8">
          <p role="alert" className="mr-auto text-sm text-red-400">
            {error}
          </p>
          <button type="button" onClick={onClose} className={ghostButton}>
            Batal
          </button>
          <button type="submit" disabled={reading} className={primaryButton}>
            {isNew ? "Tambah ke daftar" : "Simpan ke daftar"}
          </button>
        </footer>
      </form>
    </dialog>
  );
};
