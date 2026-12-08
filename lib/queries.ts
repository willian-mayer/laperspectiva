import "server-only";
import { publicBackend } from "./server";
import { CARD_FIELDS, type ArticleCard } from "./types";

// Lecturas públicas: la base solo devuelve notas con estado "publicado".

export async function getSections() {
  const { data, error } = await publicBackend().from("sections").select("id, name, slug").order("position");
  if (error) throw new Error(error.message);
  return data;
}

export async function latestArticles(opts: { limit: number; kind?: "noticia" | "columna"; sectionId?: number; authorId?: string; excludeIds?: number[] }) {
  let q = publicBackend()
    .from("articles")
    .select(CARD_FIELDS)
    .eq("status", "publicado")
    .order("published_at", { ascending: false })
    .limit(opts.limit);
  if (opts.kind) q = q.eq("kind", opts.kind);
  if (opts.sectionId) q = q.eq("section_id", opts.sectionId);
  if (opts.authorId) q = q.eq("author_id", opts.authorId);
  if (opts.excludeIds?.length) q = q.not("id", "in", `(${opts.excludeIds.join(",")})`);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data as unknown as ArticleCard[];
}

export async function featuredArticle() {
  const { data, error } = await publicBackend()
    .from("articles")
    .select(CARD_FIELDS)
    .eq("status", "publicado")
    .eq("featured", true)
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as unknown as ArticleCard | null;
}

export async function articleBySlug(slug: string) {
  const { data, error } = await publicBackend()
    .from("articles")
    .select("*, sections(name, slug), profiles(id, display_name, role, bio, avatar_url)")
    .eq("slug", slug)
    .eq("status", "publicado")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
