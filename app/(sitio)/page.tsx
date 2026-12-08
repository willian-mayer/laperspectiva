import Link from "next/link";
import { Byline, Card, Kicker } from "@/components/article-card";
import { featuredArticle, getSections, latestArticles } from "@/lib/queries";
import type { ArticleCard } from "@/lib/types";

export const dynamic = "force-dynamic";

// Portada: todo lo que aparece aquí sale de las notas publicadas.
export default async function Home() {
  const [featured, recent, columns, sections] = await Promise.all([
    featuredArticle(),
    latestArticles({ limit: 60, kind: "noticia" }),
    latestArticles({ limit: 5, kind: "columna" }),
    getSections(),
  ]);

  if (!featured && recent.length === 0 && columns.length === 0) {
    return (
      <main className="wrap empty">
        <h2>Pronto, las primeras noticias</h2>
        <p className="muted">Todavía no hay notas publicadas. Cuando la redacción publique, aparecerán aquí.</p>
      </main>
    );
  }

  const lead = featured ?? recent[0] ?? columns[0];
  const rest = recent.filter((a) => a.id !== lead.id);
  const side = rest.slice(0, 4);
  const latest = rest.slice(4, 10);
  const shown = new Set([lead.id, ...side.map((a) => a.id), ...latest.map((a) => a.id)]);

  const bySection = sections
    .filter((s) => s.slug !== "opinion")
    .map((s) => ({ section: s, items: rest.filter((a) => a.sections?.slug === s.slug && !shown.has(a.id)).slice(0, 4) }))
    .filter((g) => g.items.length > 0);

  return (
    <main className="wrap home">
      <section className="lead-grid">
        <Lead a={lead} />
        <div className="side-list">
          {side.map((a) => (
            <Card key={a.id} a={a} small image={false} />
          ))}
        </div>
      </section>

      <div className="with-aside">
        <div>
          {latest.length > 0 && (
            <>
              <div className="block-title"><h3>Últimas noticias</h3></div>
              <div className="grid-3">
                {latest.map((a) => (
                  <Card key={a.id} a={a} />
                ))}
              </div>
            </>
          )}
          {bySection.map(({ section, items }) => (
            <section key={section.id}>
              <div className="block-title">
                <h3>{section.name}</h3>
                <Link href={`/seccion/${section.slug}`}>Ver más →</Link>
              </div>
              <div className="grid-4">
                {items.map((a) => (
                  <Card key={a.id} a={a} small />
                ))}
              </div>
            </section>
          ))}
        </div>

        {columns.length > 0 && (
          <aside className="opinion" style={{ marginTop: 36 }}>
            <h3>Opinión</h3>
            {columns.map((c) => (
              <div className="col" key={c.id}>
                {c.profiles && (
                  <Link href={`/autor/${c.profiles.id}`} className="who">{c.profiles.display_name}</Link>
                )}
                <Link href={`/nota/${c.slug}`} className="t">{c.title}</Link>
              </div>
            ))}
          </aside>
        )}
      </div>
    </main>
  );
}

function Lead({ a }: { a: ArticleCard }) {
  return (
    <article className="lead">
      {a.cover_url && (
        <Link href={`/nota/${a.slug}`}>
          <img src={a.cover_url} alt="" />
        </Link>
      )}
      <Kicker a={a} />
      <h2>
        <Link href={`/nota/${a.slug}`}>{a.title}</Link>
      </h2>
      {a.subtitle && <p className="sub">{a.subtitle}</p>}
      <Byline a={a} />
    </article>
  );
}
