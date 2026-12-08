import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar, Card } from "@/components/article-card";
import { latestArticles } from "@/lib/queries";
import { publicBackend } from "@/lib/server";
import { ROLE_LABEL, type Role } from "@/lib/types";

export const dynamic = "force-dynamic";

async function getAuthor(id: string) {
  const { data } = await publicBackend()
    .from("profiles")
    .select("id, display_name, role, bio, avatar_url")
    .eq("id", id)
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: PageProps<"/autor/[id]">): Promise<Metadata> {
  const a = await getAuthor((await params).id);
  return a ? { title: a.display_name } : {};
}

export default async function AuthorPage({ params }: PageProps<"/autor/[id]">) {
  const author = await getAuthor((await params).id);
  if (!author) notFound();
  const items = await latestArticles({ limit: 30, authorId: author.id });

  return (
    <main className="wrap" style={{ paddingBottom: 40 }}>
      <div className="author-card" style={{ borderBottom: "2px solid var(--rule-strong)", marginBottom: 26 }}>
        <Avatar name={author.display_name} url={author.avatar_url} size={84} />
        <div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: 36, margin: 0 }}>{author.display_name}</h1>
          <div className="muted">{ROLE_LABEL[author.role as Role] ?? author.role}</div>
          {author.bio && <p style={{ margin: "6px 0 0", color: "var(--ink-2)", maxWidth: 640 }}>{author.bio}</p>}
        </div>
      </div>
      {items.length === 0 ? (
        <p className="muted">Todavía no hay notas publicadas.</p>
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
