// Utilidades del navegador para subir imágenes: las achica antes de subirlas
// (máx. 1600 px de ancho, WebP) para que el sitio cargue rápido.

const MAX_SIDE = 1600;

export async function compressImage(file: Blob): Promise<Blob> {
  if (file.type === "image/gif") return file; // los GIF animados se suben tal cual
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  // Safari antiguo no genera WebP: en ese caso, JPEG.
  if (out && out.type === "image/webp") return out;
  return (await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85))) ?? file;
}

export async function uploadImage(file: Blob): Promise<string> {
  const small = await compressImage(file);
  const ext = small.type === "image/webp" ? "webp" : small.type === "image/png" ? "png" : small.type === "image/gif" ? "gif" : "jpg";
  const form = new FormData();
  form.append("file", new File([small], `imagen.${ext}`, { type: small.type }));
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error ?? "No se pudo subir la imagen");
  return json.url;
}

export function pickImage(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/gif";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}
