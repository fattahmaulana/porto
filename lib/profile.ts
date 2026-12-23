import { isAllowedIcon } from "./projects";

export type Education = { period: string; school: string; major: string };
export type Skill = { name: string; src: string };
export type Profile = {
  about: string;
  education: Education[];
  skills: Skill[];
};

export const PROFILE_LIMITS = {
  about: 700,
  education: 4,
  period: 30,
  school: 80,
  skills: 30,
  skillName: 40,
} as const;

type ParseResult =
  | { ok: true; profile: Profile }
  | { ok: false; error: string };

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const rows = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.map((item) => item ?? {}) : [];

/** Memeriksa isi About Me dan Tech Stack. Dipakai di server sebelum disimpan. */
export function parseProfile(input: unknown): ParseResult {
  const fail = (error: string): ParseResult => ({ ok: false, error });
  const source = (input ?? {}) as Record<string, unknown>;

  const about = text(source.about);
  if (!about || about.length > PROFILE_LIMITS.about)
    return fail(`About Me: isi teks, maksimal ${PROFILE_LIMITS.about} huruf.`);

  const education = rows(source.education).map((row) => ({
    period: text(row.period),
    school: text(row.school),
    major: text(row.major),
  }));
  if (education.length > PROFILE_LIMITS.education)
    return fail(`Pendidikan: maksimal ${PROFILE_LIMITS.education} baris.`);
  for (const { period, school, major } of education) {
    if (!period || !school) return fail("Pendidikan: isi tahun dan nama kampus.");
    if (
      period.length > PROFILE_LIMITS.period ||
      school.length > PROFILE_LIMITS.school ||
      major.length > PROFILE_LIMITS.school
    )
      return fail("Pendidikan: teks terlalu panjang.");
  }

  const skills = rows(source.skills).map((row) => ({
    name: text(row.name),
    src: text(row.src),
  }));
  if (skills.length > PROFILE_LIMITS.skills)
    return fail(`Tech Stack: maksimal ${PROFILE_LIMITS.skills} ikon.`);
  if (new Set(skills.map((skill) => skill.src)).size !== skills.length)
    return fail("Tech Stack: ada ikon ganda.");
  for (const { name, src } of skills) {
    if (!name || name.length > PROFILE_LIMITS.skillName)
      return fail("Tech Stack: isi nama setiap ikon.");
    if (!isAllowedIcon(src)) return fail(`Tech Stack: ikon ${name} tidak sah.`);
  }

  return { ok: true, profile: { about, education, skills } };
}
