# Portofolio Fattah Maulana

Portofolio Next.js dengan halaman admin di `/admin`. Proyek ini tidak memakai database.

## Cara data disimpan

- Daftar proyek ada di `data/projects.json`.
- About Me, pendidikan, dan tech stack ada di `data/profile.json`.
- Gambar dan ikon baru ada di `public/uploads`.
- Tombol **Terbitkan** membuat satu commit di repo GitHub ini. Vercel lalu membangun ulang situs, biasanya 1 sampai 3 menit.

## Pasang di Vercel

1. Unggah folder ini ke repo GitHub.
2. Buat token di GitHub: Settings > Developer settings > Personal access tokens > Fine-grained tokens. Pilih repo ini saja. Beri izin **Contents: Read and write**.
3. Impor repo di Vercel.
4. Isi Environment Variables untuk Production:
   - `ADMIN_PASSWORD`: kata sandi admin, minimal 10 karakter.
   - `GITHUB_TOKEN`: token dari langkah 2.
5. Deploy, lalu buka `/admin`.

Token GitHub punya masa berlaku. Ganti nilainya di Vercel sebelum habis, lalu deploy ulang.

## Jalankan di komputer sendiri

```bash
npm install
cp .env.example .env.local   # isi ADMIN_PASSWORD, kosongkan GITHUB_TOKEN
npm run dev
```

Buka http://localhost:3000 dan http://localhost:3000/admin. Dalam mode ini data langsung ditulis ke folder proyek.

## Ubah bagian lain

| Bagian | File |
| --- | --- |
| Media sosial dan menu | `data/index.ts` |
| Empat kartu keahlian yang berputar | `components/card/SkillCardBack.tsx` |
| Nama, email, judul situs | `config/index.ts` |
| Kartu 3D dan teks hero | `components/band/App.js` |
| Ikon teknologi bawaan di admin | `lib/projects.ts` |

## Lisensi

MIT. Lihat `LICENSE`.
