"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/** Gambar proyek. Menampilkan pesan bila file belum ikut ter-deploy. */
export const ProjectImage = ({
  src,
  className,
}: {
  src: string;
  className?: string;
}) => {
  const [failed, setFailed] = useState("");

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900",
        className
      )}
    >
      {src && failed !== src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          onError={() => setFailed(src)}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-white/50">
          {src ? "Menunggu deploy" : "Belum ada gambar"}
        </span>
      )}
    </div>
  );
};
