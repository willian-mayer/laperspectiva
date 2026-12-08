import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Card } from "@/components/article-card";
import { excerpt, formatDate } from "@/lib/format";
import { articleBySlug, latestArticles } from "@/lib/queries";
import { ROLE_LABEL, type Role } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/nota/[slug]">): Promise<Metadata> {
  const a = await articleBySlug((await params).slug);
  if (!a) return {};
  const description = a.subtitle ?? excerpt(a.body_html, 160);
  return {
    title: a.title,
    description,
    openGraph: {
      type: "article",
      title: a.title,
      description,
      publishedTime: a.published_at ?? undefined,
      images: a.cover_url ? [a.cover_url] : undefined,
    },
    twitter: { card: a.cover_url ? "summary_large_image" : "summary" },
  };
}

export default async function ArticlePage({ params }: PageProps<"/nota/[slug]">) {
  const a = await articleBySlug((await params).slug);
  if (!a) notFound();
  const author = a.profiles;
  const related = await latestArticles({
    limit: 3,
    sectionId: a.section_id ?? undefined,
    excludeIds: [a.id],
  });

  return (
    <main className="wrap article">
      <header>
        {a.kind === "columna" ? (
          <span className="column-badge">Columna de opinión</span>
        ) : (
          a.sections && (
            <Link href={`/seccion/${a.sections.slug}`} className="kicker" style={{ color: "var(--accent)", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {a.sections.name}
            </Link>
          )
        )}
        <h1>{a.title}</h1>
        {a.subtitle && <p className="sub">{a.subtitle}</p>}
        <div className="meta">
          {author && (
            <span>
              Por <Link href={`/autor/${author.id}`}>{author.display_name}</Link>
            </span>
          )}
          <span>{formatDate(a.published_at, true)}</span>
          {a.updated_at && a.published_at && new Date(a.updated_at).getTime() - new Date(a.published_at).getTime() > 3600_000 && (
            <span className="muted">Actualizado: {formatDate(a.updated_at, true)}</span>
          )}
        </div>
      </header>

      {a.cover_url && (
        <figure className="cover">
          <img src={a.cover_url} alt={a.cover_caption ?? ""} />
          {a.cover_caption && <figcaption>{a.cover_caption}</figcaption>}
        </figure>
      )}

      {/* El HTML se limpia (sanitize) al guardar la nota. */}
      <div className="prose" style={{ marginTop: a.cover_url ? 0 : 28 }} dangerouslySetInnerHTML={{ __html: a.body_html }} />

      {author && (
        <div className="prose">
          <div className="author-card" style={{ borderTop: "1px solid var(--rule)", marginTop: 30 }}>
            <Avatar name={author.display_name} url={author.avatar_url} />
            <div style={{ fontFamily: "var(--sans)", fontSize: 15 }}>
              <Link href={`/autor/${author.id}`} style={{ fontWeight: 700 }}>{author.display_name}</Link>
              <div className="muted">{ROLE_LABEL[author.role as Role] ?? author.role}</div>
              {author.bio && <div style={{ color: "var(--ink-2)", marginTop: 4 }}>{author.bio}</div>}
            </div>
          </div>
        </div>
      )}

      {related.length > 0 && (
        <section style={{ maxWidth: 980, margin: "20px auto 0" }}>
          <div className="block-title"><h3>También te puede interesar</h3></div>
          <div className="grid-3">
            {related.map((r) => (
              <Card key={r.id} a={r} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
