"use client";

import { useState } from "react";
import {
  IoAdd,
  IoArrowDown,
  IoArrowUp,
  IoClose,
  IoCloudUploadOutline,
} from "react-icons/io5";

import { PROFILE_LIMITS as LIMITS, type Skill } from "@/lib/profile";
import { cn } from "@/lib/utils";

import { prepareIcon } from "./compress-image";
import { ghostButton, iconButton } from "./styles";

type SkillsPanelProps = {
  skills: Skill[];
  options: Skill[];
  pendingImages: Record<string, string>;
  onChange: (skills: Skill[]) => void;
  onUpload: (url: string, dataUrl: string) => void;
};

export const SkillsPanel = ({
  skills,
  options,
  pendingImages,
  onChange,
  onUpload,
}: SkillsPanelProps) => {
  const [error, setError] = useState("");
  const full = skills.length >= LIMITS.skills;
  const selected = new Set(skills.map((skill) => skill.src));
  const available = options.filter((option) => !selected.has(option.src));

  const move = (index: number, step: -1 | 1) => {
    const next = [...skills];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const dataUrl = await prepareIcon(file);
      const name = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim()
        .slice(0, LIMITS.skillName);
      const slug = name.toLowerCase().replace(/[^a-z\d]+/g, "-").slice(0, 30);
      const url = `/uploads/icon-${slug}-${Date.now().toString(36)}.png`;
      onUpload(url, dataUrl);
      onChange([...skills, { name: name || "Ikon baru", src: url }]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Ikon gagal dibaca.");
    }
  };

  const icon = (src: string, size: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pendingImages[src] ?? src}
      alt=""
      className={cn("shrink-0 object-contain brightness-0 invert", size)}
    />
  );

  return (
    <section className="py-8 sm:py-10">
      <h1 className="text-3xl font-bold md:text-4xl">Tech Stack</h1>
      <p className="mt-1 text-white-200">
        {skills.length} ikon tampil di kotak Technical Skills.
      </p>

      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {skills.map((skill, index) => (
          <li
            key={skill.src}
            className="flex items-center gap-2 rounded-2xl border border-white/[0.1] bg-[#0b0b0b] p-3"
          >
            <span className="grid size-11 shrink-0 place-items-center">
              {icon(skill.src, "!h-8 !w-8")}
            </span>
            {skill.src.startsWith("/uploads/") ? (
              <input
                value={skill.name}
                maxLength={LIMITS.skillName}
                aria-label="Nama ikon"
                onChange={(event) =>
                  onChange(
                    skills.map((item, i) =>
                      i === index ? { ...item, name: event.target.value } : item
                    )
                  )
                }
                className="min-w-0 flex-1 rounded-lg border border-white/[0.15] bg-black px-2 py-2 text-base focus:border-purple focus:outline-none"
              />
            ) : (
              <span className="min-w-0 flex-1 truncate font-medium">{skill.name}</span>
            )}
            <button type="button" className={iconButton} disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Naikkan ${skill.name}`}>
              <IoArrowUp />
            </button>
            <button type="button" className={iconButton} disabled={index === skills.length - 1} onClick={() => move(index, 1)} aria-label={`Turunkan ${skill.name}`}>
              <IoArrowDown />
            </button>
            <button type="button" className={cn(iconButton, "hover:border-red-400 hover:text-red-400")} onClick={() => onChange(skills.filter((_, i) => i !== index))} aria-label={`Hapus ${skill.name}`}>
              <IoClose size={18} />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-3xl border border-white/[0.1] bg-[#0b0b0b] p-5 sm:p-8">
        <h2 className="text-lg font-bold">Tambah ikon</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {available.map((option) => (
            <button
              key={option.src}
              type="button"
              disabled={full}
              onClick={() => onChange([...skills, option])}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/[0.15] px-4 text-sm text-white-200 transition hover:border-purple hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple disabled:opacity-35"
            >
              {icon(option.src, "!h-4 !w-4")}
              {option.name}
              <IoAdd />
            </button>
          ))}
        </div>
        <label
          className={cn(
            ghostButton,
            "mt-5 cursor-pointer focus-within:border-purple",
            full && "pointer-events-none opacity-40"
          )}
        >
          <IoCloudUploadOutline size={18} /> Unggah ikon sendiri
          <input
            type="file"
            disabled={full}
            accept="image/svg+xml,image/png,image/webp"
            className="sr-only"
            onChange={(event) => {
              upload(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        <p className="mt-2 text-xs text-white/60">
          SVG atau PNG dengan latar transparan. Situs menampilkan ikon berwarna putih.
        </p>
        <p role="alert" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      </div>
    </section>
  );
};
