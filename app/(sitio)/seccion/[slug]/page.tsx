import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/article-card";
import { getSections, latestArticles } from "@/lib/queries";

export const dynamic = "force-dynamic";

async function findSection(slug: string) {
  return (await getSections()).find((s) => s.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/seccion/[slug]">): Promise<Metadata> {
  const s = await findSection((await params).slug);
  return s ? { title: s.name } : {};
}

export default async function SectionPage({ params }: PageProps<"/seccion/[slug]">) {
  const section = await findSection((await params).slug);
  if (!section) notFound();
  // "Opinión" reúne las columnas, además de lo que se cargue en esa sección.
  const items =
    section.slug === "opinion"
      ? mergeByDate(await latestArticles({ limit: 30, kind: "columna" }), await latestArticles({ limit: 30, sectionId: section.id }))
      : await latestArticles({ limit: 30, sectionId: section.id });

  return (
    <main className="wrap" style={{ paddingBottom: 40 }}>
      <div className="page-head"><h1>{section.name}</h1></div>
      {items.length === 0 ? (
        <p className="muted">Todavía no hay notas publicadas en esta sección.</p>
      ) : (
        <div className="grid-3">
          {items.map((a) => (
            <Card key={a.id} a={a} />
          ))}
        </div>
      )}
    </main>
  );
}

function mergeByDate<T extends { id: number; published_at: string | null }>(a: T[], b: T[]) {
  const seen = new Map<number, T>();
  for (const x of [...a, ...b]) seen.set(x.id, x);
  return [...seen.values()].sort((x, y) => (y.published_at ?? "").localeCompare(x.published_at ?? ""));
}
