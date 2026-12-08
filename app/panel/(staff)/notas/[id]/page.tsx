import { notFound } from "next/navigation";
import { ArticleEditor } from "@/components/article-editor";
import { requireStaff } from "@/lib/server";
import type { Kind, Status } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EditArticle({ params }: PageProps<"/panel/notas/[id]">) {
  const staff = await requireStaff();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const [{ data: a }, { data: sections }] = await Promise.all([
    staff.backend.from("articles").select("*").eq("id", id).maybeSingle(),
    staff.backend.from("sections").select("id, name").order("position"),
  ]);
  // La base solo devuelve la nota si es propia o si eres admin (o si está publicada).
  if (!a || (staff.role !== "admin" && a.author_id !== staff.user.id)) notFound();

  return (
    <>
      <h1>Editar nota</h1>
      <ArticleEditor
        key={a.id}
        role={staff.role}
        sections={sections ?? []}
        initial={{
          id: a.id,
          slug: a.slug,
          title: a.title,
          subtitle: a.subtitle ?? "",
          body_html: a.body_html,
          cover_url: a.cover_url,
          cover_caption: a.cover_caption ?? "",
          section_id: a.section_id,
          kind: a.kind as Kind,
          status: a.status as Status,
          featured: a.featured,
        }}
      />
    </>
  );
}
