import Link from "next/link";
import { requireStaff } from "@/lib/server";
import { formatDate } from "@/lib/format";
import { STATUS_LABEL, type Status } from "@/lib/types";
import { RowActions } from "./row-actions";

export const dynamic = "force-dynamic";

const FILTERS: { key: string; label: string }[] = [
  { key: "todas", label: "Todas" },
  { key: "revision", label: "En revisión" },
  { key: "borrador", label: "Borradores" },
  { key: "publicado", label: "Publicadas" },
];

export default async function NotesPage({ searchParams }: PageProps<"/panel">) {
  const staff = await requireStaff();
  const isAdmin = staff.role === "admin";
  const sp = await searchParams;
  const filter = typeof sp.estado === "string" ? sp.estado : "todas";

  let q = staff.backend
    .from("articles")
    .select("id, slug, title, kind, status, featured, updated_at, published_at, author_id, sections(name), profiles(display_name)")
    .order("updated_at", { ascending: false })
    .limit(200);
  // La base ya limita lo que ve cada uno; aquí además separamos "mis notas" para el equipo.
  if (!isAdmin) q = q.eq("author_id", staff.user.id);
  if (filter !== "todas") q = q.eq("status", filter);
  const { data: notes, error } = await q;
  if (error) throw new Error(error.message);

  const pending = isAdmin
    ? (await staff.backend.from("articles").select("id", { count: "exact", head: true }).eq("status", "revision")).count ?? 0
    : 0;

  return (
    <>
      <div className="row-head">
        <h1 style={{ margin: 0 }}>{isAdmin ? "Todas las notas" : "Mis notas"}</h1>
        <Link href="/panel/notas/nueva" className="button">+ Nueva nota</Link>
      </div>

      {isAdmin && pending > 0 && filter !== "revision" && (
        <div className="notice">
          Hay {pending} {pending === 1 ? "nota esperando" : "notas esperando"} revisión.{" "}
          <Link href="/panel?estado=revision" style={{ textDecoration: "underline" }}>Revisarlas</Link>
        </div>
      )}

      <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "todas" ? "/panel" : `/panel?estado=${f.key}`}
            className={filter === f.key ? "button-secondary" : "text-button"}
            style={filter === f.key ? { borderColor: "var(--ink)" } : undefined}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {notes.length === 0 ? (
        <div className="box" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted" style={{ marginTop: 0 }}>No hay notas aquí todavía.</p>
          <Link href="/panel/notas/nueva" className="button">Escribir la primera</Link>
        </div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Título</th>
              {isAdmin && <th className="hide-sm">Autor</th>}
              <th className="hide-sm">Sección</th>
              <th>Estado</th>
              <th className="hide-sm">Actualizada</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {notes.map((n) => {
              const canEdit = isAdmin || n.status !== "publicado";
              return (
                <tr key={n.id}>
                  <td className="title">
                    {canEdit ? <Link href={`/panel/notas/${n.id}`}>{n.title}</Link> : n.title}
                    {n.kind === "columna" && <span className="badge" style={{ marginLeft: 8 }}>Columna</span>}
                    {n.featured && <span className="badge admin" style={{ marginLeft: 8 }}>★ Principal</span>}
                  </td>
                  {isAdmin && <td className="hide-sm">{n.profiles?.display_name}</td>}
                  <td className="hide-sm">{n.sections?.name ?? "—"}</td>
                  <td><span className={`badge ${n.status}`}>{STATUS_LABEL[n.status as Status]}</span></td>
                  <td className="hide-sm muted">{formatDate(n.updated_at)}</td>
                  <td style={{ textAlign: "right" }}>
                    <RowActions
                      id={n.id}
                      slug={n.slug}
                      status={n.status as Status}
                      featured={n.featured}
                      isAdmin={isAdmin}
                      canDelete={isAdmin || n.status === "borrador"}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
