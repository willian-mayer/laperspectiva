import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { ArticleCard } from "@/lib/types";

export function Kicker({ a }: { a: ArticleCard }) {
  if (a.kind === "columna") return <span className="kicker">Opinión</span>;
  return a.sections ? <span className="kicker">{a.sections.name}</span> : null;
}

export function Byline({ a }: { a: ArticleCard }) {
  return (
    <div className="byline">
      {a.profiles && (
        <>
          Por <strong>{a.profiles.display_name}</strong> ·{" "}
        </>
      )}
      {formatDate(a.published_at)}
    </div>
  );
}

export function Card({ a, small, image = true }: { a: ArticleCard; small?: boolean; image?: boolean }) {
  return (
    <article className={small ? "card small" : "card"}>
      {image && a.cover_url && (
        <Link href={`/nota/${a.slug}`}>
          <img src={a.cover_url} alt="" loading="lazy" />
        </Link>
      )}
      <Kicker a={a} />
      <h4>
        <Link href={`/nota/${a.slug}`}>{a.title}</Link>
      </h4>
      {!small && a.subtitle && <p>{a.subtitle}</p>}
      <Byline a={a} />
    </article>
  );
}

export function Avatar({ name, url, size = 64 }: { name: string; url?: string | null; size?: number }) {
  if (url) return <img className="avatar" src={url} alt="" style={{ width: size, height: size }} />;
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
