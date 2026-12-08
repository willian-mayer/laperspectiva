import "server-only";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// Imágenes: en AWS se guardan en un bucket S3 conectado a la app con
//   aws amplifygen3 integration connect s3 --name imagenes --id <bucket>
// que le da a la app BUCKET_NAME y BUCKET_REGION. En desarrollo local, sin
// bucket, se guardan en la carpeta .local-media/ del proyecto.

const bucket = process.env.BUCKET_NAME;
const region = process.env.BUCKET_REGION;
const LOCAL_DIR = path.join(process.cwd(), ".local-media");
const PREFIX = "imagenes/";

let s3: S3Client | undefined;
function client() {
  s3 ??= new S3Client({ region });
  return s3;
}

export function storageReady() {
  return Boolean(bucket) || process.env.NODE_ENV !== "production";
}

// Devuelve la URL pública (/media/<clave>) de la imagen guardada.
export async function saveImage(bytes: Uint8Array, contentType: string, ext: string) {
  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
  if (bucket) {
    await client().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: PREFIX + key,
        Body: bytes,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
  } else {
    const file = path.join(LOCAL_DIR, key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }
  return `/media/${key}`;
}

export async function readImage(key: string): Promise<{ body: Uint8Array; contentType: string } | null> {
  if (!/^\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(key)) return null;
  const contentType = CONTENT_TYPES[key.split(".").pop()!];
  try {
    if (bucket) {
      const res = await client().send(new GetObjectCommand({ Bucket: bucket, Key: PREFIX + key }));
      if (!res.Body) return null;
      return { body: await res.Body.transformToByteArray(), contentType: res.ContentType ?? contentType };
    }
    return { body: await readFile(path.join(LOCAL_DIR, key)), contentType };
  } catch {
    return null;
  }
}

export const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};
