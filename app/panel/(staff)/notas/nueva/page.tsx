import { ArticleEditor } from "@/components/article-editor";
import { requireStaff } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function NewArticle() {
  const staff = await requireStaff();
  const { data: sections } = await staff.backend.from("sections").select("id, name").order("position");
  return (
    <>
      <h1>Nueva nota</h1>
      <ArticleEditor
        role={staff.role}
        sections={sections ?? []}
        initial={{
          title: "",
          subtitle: "",
          body_html: "",
          cover_url: null,
          cover_caption: "",
          section_id: null,
          kind: staff.role === "columnista" ? "columna" : "noticia",
          status: "borrador",
          featured: false,
        }}
      />
    </>
  );
}
