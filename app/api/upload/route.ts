import { getStaff } from "@/lib/server";
import { CONTENT_TYPES, saveImage, storageReady } from "@/lib/storage";

const MAX_BYTES = 4 * 1024 * 1024; // el navegador ya comprime antes de subir

// Sube una imagen (portada o imagen dentro de la nota). Solo para el equipo.
export async function POST(req: Request) {
  const staff = await getStaff();
  if (!staff) return Response.json({ error: "No autorizado" }, { status: 401 });
  if (!storageReady()) {
    return Response.json(
      { error: "Falta conectar el bucket de imágenes (ver README, paso 5)." },
      { status: 503 },
    );
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Falta el archivo" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "La imagen supera 4 MB" }, { status: 413 });

  const ext = Object.entries(CONTENT_TYPES).find(([, type]) => type === file.type)?.[0];
  if (!ext) return Response.json({ error: "Formato no admitido (usa JPG, PNG, WebP o GIF)" }, { status: 415 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!looksLikeImage(bytes, ext)) return Response.json({ error: "El archivo no es una imagen válida" }, { status: 415 });

  const url = await saveImage(bytes, file.type, ext);
  return Response.json({ url });
}

// Comprueba la "firma" de los primeros bytes del archivo.
function looksLikeImage(b: Uint8Array, ext: string) {
  const hex = Array.from(b.slice(0, 12), (x) => x.toString(16).padStart(2, "0")).join("");
  switch (ext) {
    case "jpg": return hex.startsWith("ffd8ff");
    case "png": return hex.startsWith("89504e47");
    case "gif": return hex.startsWith("47494638");
    case "webp": return hex.startsWith("52494646") && hex.slice(16, 24) === "57454250";
    default: return false;
  }
}
