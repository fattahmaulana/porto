"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { MagicButton } from "@/components/ui/magic-button";

import { inputClass } from "./styles";

export const LoginForm = ({ configured }: { configured: boolean }) => {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.ok) return window.location.reload();
      const body = await response.json().catch(() => null);
      setError(body?.error ?? "Gagal masuk. Coba lagi.");
    } catch {
      setError("Tidak ada koneksi. Coba lagi.");
    }
    setBusy(false);
  };

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-black p-5 bg-grid-white/[0.04]">
      <div className="pointer-events-none absolute inset-0 bg-black [mask-image:radial-gradient(ellipse_at_center,transparent_10%,black_75%)]" />
      <form
        // POST menjaga kata sandi agar tidak pernah masuk ke alamat URL.
        method="post"
        onSubmit={submit}
        className="relative w-full max-w-sm rounded-3xl border border-white/[0.1] bg-[#0b0b0b] p-7 sm:p-8"
      >
        <h1 className="font-skill text-4xl uppercase">Admin</h1>
        <p className="mt-1 text-sm text-white-200">
          Kelola isi portofolio Anda.
        </p>

        {configured ? (
          <>
            <label htmlFor="password" className="mt-7 block text-sm font-medium">
              Kata sandi
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              className={inputClass}
            />
            <p role="alert" className="min-h-9 py-2 text-sm text-red-400">
              {error}
            </p>
            <fieldset
              disabled={busy || !ready}
              className={busy ? "opacity-60" : ""}
            >
              <MagicButton
                title={busy ? "Memeriksa..." : "Masuk"}
                buttonClasses="md:mt-0 md:w-full"
              />
            </fieldset>
          </>
        ) : (
          <p className="mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
            Admin belum aktif. Isi <code>ADMIN_PASSWORD</code> dengan minimal 10
            karakter di Environment Variables, lalu deploy ulang.
          </p>
        )}

        <Link
          href="/"
          prefetch={false}
          className="mt-6 block text-center text-sm text-white-200 hover:text-purple"
        >
          Kembali ke portofolio
        </Link>
      </form>
    </main>
  );
};
