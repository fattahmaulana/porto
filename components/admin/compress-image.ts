const MAX_WIDTH = 1400;
const MAX_HEIGHT = 2400;

export type PreparedImage = {
  extension: "webp" | "jpg";
  /** Untuk pratinjau di halaman admin. */
  dataUrl: string;
};

/** Mengecilkan gambar di browser agar unggahan cepat dan situs tetap ringan. */
export async function compressImage(file: File): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("File ini bukan gambar yang didukung. Pakai PNG, JPG, atau WebP.");
  });
  const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Browser ini tidak bisa memproses gambar.");
  // Latar hitam untuk gambar transparan, sama dengan latar situs.
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Safari belum bisa menulis WebP dan membalas dengan PNG, jadi pakai JPG.
  const webp = canvas.toDataURL("image/webp", 0.85);
  if (webp.startsWith("data:image/webp"))
    return { extension: "webp", dataUrl: webp };
  return { extension: "jpg", dataUrl: canvas.toDataURL("image/jpeg", 0.85) };
}

const ICON_SIZE = 192;

/**
 * Mengubah ikon (SVG, PNG, WebP) menjadi PNG transparan.
 * SVG tidak disimpan apa adanya karena bisa memuat skrip.
 */
export async function prepareIcon(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("File ikon tidak bisa dibaca. Pakai SVG, PNG, atau WebP.");
    });
    const width = image.naturalWidth || ICON_SIZE;
    const height = image.naturalHeight || ICON_SIZE;
    const scale = ICON_SIZE / Math.max(width, height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Browser ini tidak bisa memproses gambar.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    // Situs mewarnai ikon jadi putih, jadi latar harus transparan.
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let visible = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) visible++;
    const share = visible / (data.length / 4);
    if (share === 0) throw new Error("Ikon ini kosong.");
    if (share > 0.97)
      throw new Error("Latar ikon harus transparan. Pakai SVG atau PNG transparan.");
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
