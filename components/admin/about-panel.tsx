"use client";

import { IoAdd, IoTrashOutline } from "react-icons/io5";

import {
  PROFILE_LIMITS as LIMITS,
  type Education,
  type Profile,
} from "@/lib/profile";
import { cn } from "@/lib/utils";

import { ghostButton, iconButton, inputClass } from "./styles";

const FIELDS = [
  { key: "period", label: "Tahun", placeholder: "2022 – 2026", max: LIMITS.period },
  { key: "school", label: "Kampus atau sekolah", placeholder: "", max: LIMITS.school },
  { key: "major", label: "Jurusan (opsional)", placeholder: "", max: LIMITS.school },
] as const;

export const AboutPanel = ({
  profile,
  onChange,
}: {
  profile: Profile;
  onChange: (patch: Partial<Profile>) => void;
}) => {
  const { about, education } = profile;
  const update = (index: number, patch: Partial<Education>) =>
    onChange({
      education: education.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      ),
    });

  return (
    <section className="py-8 sm:py-10">
      <h1 className="text-3xl font-bold md:text-4xl">About Me</h1>

      <div className="mt-6 rounded-3xl border border-white/[0.1] bg-[#0b0b0b] p-5 sm:p-8">
        <label className="block text-sm font-medium">
          Tentang Anda
          <textarea
            value={about}
            rows={7}
            maxLength={LIMITS.about}
            onChange={(event) => onChange({ about: event.target.value })}
            className={cn(inputClass, "resize-y font-normal leading-relaxed")}
          />
          <span className="text-xs font-normal text-white/60">
            {about.length}/{LIMITS.about}
          </span>
        </label>
      </div>

      <div className="mt-4 rounded-3xl border border-white/[0.1] bg-[#0b0b0b] p-5 sm:p-8">
        <h2 className="text-lg font-bold">Pendidikan</h2>
        {education.length === 0 && (
          <p className="mt-2 text-sm text-white-200">
            Kosong. Bagian Education tidak tampil di situs.
          </p>
        )}
        <ul className="divide-y divide-white/[0.1]">
          {education.map((item, index) => (
            <li
              key={index}
              className="grid items-end gap-4 py-5 sm:grid-cols-[9rem_1fr_1fr_auto]"
            >
              {FIELDS.map(({ key, label, placeholder, max }) => (
                <label key={key} className="block text-sm font-medium">
                  {label}
                  <input
                    value={item[key]}
                    maxLength={max}
                    placeholder={placeholder}
                    onChange={(event) => update(index, { [key]: event.target.value })}
                    className={cn(inputClass, "font-normal")}
                  />
                </label>
              ))}
              <button
                type="button"
                aria-label={`Hapus pendidikan ${item.school || index + 1}`}
                onClick={() =>
                  onChange({ education: education.filter((_, i) => i !== index) })
                }
                className={cn(iconButton, "hover:border-red-400 hover:text-red-400")}
              >
                <IoTrashOutline size={18} />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={education.length >= LIMITS.education}
          onClick={() =>
            onChange({
              education: [...education, { period: "", school: "", major: "" }],
            })
          }
          className={cn(ghostButton, "mt-2")}
        >
          <IoAdd size={18} /> Tambah pendidikan
        </button>
      </div>
    </section>
  );
};
