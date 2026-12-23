import type { Metadata } from "next";

import { Dashboard } from "@/components/admin/dashboard";
import { LoginForm } from "@/components/admin/login-form";
import { isAuthConfigured, isLoggedIn } from "@/lib/auth";
import { loadContent, StorageError, storageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Portofolio",
  robots: { index: false, follow: false },
};

const AdminPage = async () => {
  if (!(await isLoggedIn()))
    return <LoginForm configured={isAuthConfigured()} />;

  const result = await loadContent().catch((error: unknown) => {
    console.error(error);
    return error instanceof StorageError
      ? error.message
      : "Data gagal dimuat.";
  });

  if (typeof result === "string")
    return (
      <main className="grid min-h-screen place-items-center bg-black p-6">
        <div className="max-w-md rounded-3xl border border-white/[0.1] bg-[#111]/70 p-8">
          <h1 className="font-skill text-3xl">Gagal memuat</h1>
          <p className="mt-3 text-white-200">{result}</p>
        </div>
      </main>
    );

  return <Dashboard initial={result} mode={storageMode()} />;
};

export default AdminPage;
