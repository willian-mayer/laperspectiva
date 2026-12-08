import { readImage } from "@/lib/storage";

// Sirve las imágenes subidas. El CDN de Amplify las guarda en caché.
export async function GET(_req: Request, ctx: RouteContext<"/media/[...key]">) {
  const { key } = await ctx.params;
  const image = await readImage(key.join("/"));
  if (!image) return new Response("No encontrada", { status: 404 });
  return new Response(Buffer.from(image.body), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
