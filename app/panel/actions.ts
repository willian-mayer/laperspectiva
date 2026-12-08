"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/server";
import { cleanArticleHtml } from "@/lib/sanitize";
import { slugify } from "@/lib/format";
import type { Kind, Role, Status } from "@/lib/types";

// Todas las acciones corren en el servidor como el usuario que inició sesión.
// Además de estas comprobaciones, la base de datos aplica sus propias reglas (RLS).

type Result = { ok: true; id?: number } | { ok: false; error: string };

export type ArticleInput = {
  id?: number;
  title: string;
  subtitle: string;
  body_html: string;
  cover_url: string | null;
  cover_caption: string;
  section_id: number | null;
  kind: Kind;
  status: Status;
  featured: boolean;
};

export async function saveArticle(input: ArticleInput): Promise<Result> {
  const staff = await requireStaff();
  const isAdmin = staff.role === "admin";

  const title = input.title.trim();
  if (!title) return { ok: false, error: "La nota necesita un título." };
  if (title.length > 200) return { ok: false, error: "El título es demasiado largo (máx. 200 caracteres)." };
  if (input.status === "publicado" && !isAdmin) {
    return { ok: false, error: "Solo el administrador puede publicar. Envía la nota a revisión." };
  }
  if (input.cover_url && !input.cover_url.startsWith("/media/") && !/^https:\/\//.test(input.cover_url)) {
    return { ok: false, error: "La imagen de portada no es válida." };
  }

  const row = {
    title,
    subtitle: input.subtitle.trim() || null,
    body_html: cleanArticleHtml(input.body_html),
    cover_url: input.cover_url || null,
    cover_caption: input.cover_caption.trim() || null,
    section_id: input.section_id,
    kind: staff.role === "columnista" ? ("columna" as const) : input.kind,
    status: input.status,
    featured: isAdmin ? input.featured : false,
  };

  if (input.id) {
    const { data, error } = await staff.backend.from("articles").update(row).eq("id", input.id).select("id, slug");
    if (error) return { ok: false, error: traducir(error.message) };
    if (!data?.length) return { ok: false, error: "No puedes editar esta nota (puede que ya esté publicada)." };
    if (row.featured) await unfeatureOthers(staff, input.id);
    revalidar(data[0].slug);
    return { ok: true, id: input.id };
  }

  const { data, error } = await staff.backend
    .from("articles")
    .insert({ ...row, slug: slugify(title) })
    .select("id, slug")
    .single();
  if (error) return { ok: false, error: traducir(error.message) };
  if (row.featured) await unfeatureOthers(staff, data.id);
  revalidar(data.slug);
  return { ok: true, id: data.id };
}

// Solo una nota principal en portada a la vez.
async function unfeatureOthers(staff: Awaited<ReturnType<typeof requireStaff>>, keepId: number) {
  await staff.backend.from("articles").update({ featured: false }).eq("featured", true).neq("id", keepId);
}

export async function setArticleStatus(id: number, status: Status): Promise<Result> {
  const staff = await requireAdmin();
  const { data, error } = await staff.backend.from("articles").update({ status }).eq("id", id).select("slug");
  if (error) return { ok: false, error: traducir(error.message) };
  if (!data?.length) return { ok: false, error: "Nota no encontrada." };
  revalidar(data[0].slug);
  return { ok: true };
}

export async function toggleFeatured(id: number, featured: boolean): Promise<Result> {
  const staff = await requireAdmin();
  const { data, error } = await staff.backend.from("articles").update({ featured }).eq("id", id).select("slug");
  if (error) return { ok: false, error: traducir(error.message) };
  if (featured) await unfeatureOthers(staff, id);
  revalidar(data?.[0]?.slug);
  return { ok: true };
}

export async function deleteArticle(id: number): Promise<Result> {
  const staff = await requireStaff();
  const { data, error } = await staff.backend.from("articles").delete().eq("id", id).select("id");
  if (error) return { ok: false, error: traducir(error.message) };
  if (!data?.length) return { ok: false, error: "No puedes borrar esta nota." };
  revalidar();
  return { ok: true };
}

// ---------- Equipo (solo admin) ----------

export async function inviteMember(form: FormData): Promise<Result> {
  const staff = await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const display_name = String(form.get("display_name") ?? "").trim();
  const role = String(form.get("role") ?? "") as Role;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Email inválido." };
  if (!display_name) return { ok: false, error: "Escribe el nombre que se mostrará en las notas." };
  if (!["admin", "periodista", "columnista"].includes(role)) return { ok: false, error: "Rol inválido." };
  const { error } = await staff.backend.from("invitations").insert({ email, display_name, role });
  if (error) {
    return { ok: false, error: error.message.includes("duplicate") ? "Ese email ya tiene una invitación." : traducir(error.message) };
  }
  revalidatePath("/panel/equipo");
  return { ok: true };
}

export async function revokeInvitation(email: string): Promise<Result> {
  const staff = await requireAdmin();
  const { error } = await staff.backend.from("invitations").delete().eq("email", email).is("claimed_by", null);
  if (error) return { ok: false, error: traducir(error.message) };
  revalidatePath("/panel/equipo");
  return { ok: true };
}

export async function changeRole(memberId: string, role: Role): Promise<Result> {
  const staff = await requireAdmin();
  const { error } = await staff.backend.rpc("set_member_role", { member_id: memberId, new_role: role });
  if (error) return { ok: false, error: traducir(error.message) };
  revalidatePath("/panel/equipo");
  return { ok: true };
}

// Da de baja (o reactiva) a un miembro: pierde el acceso al panel, pero sus
// notas publicadas siguen en el sitio con su firma.
export async function setMemberActive(memberId: string, active: boolean): Promise<Result> {
  const staff = await requireAdmin();
  if (memberId === staff.user.id) return { ok: false, error: "No puedes darte de baja a ti mismo." };
  const { error } = await staff.backend.rpc("set_member_active", { member_id: memberId, is_active: active });
  if (error) return { ok: false, error: traducir(error.message) };
  revalidatePath("/panel/equipo");
  return { ok: true };
}

export async function updateMyProfile(form: FormData): Promise<Result> {
  const staff = await requireStaff();
  const display_name = String(form.get("display_name") ?? "").trim();
  const bio = String(form.get("bio") ?? "").trim();
  const avatar_url = String(form.get("avatar_url") ?? "").trim();
  if (!display_name) return { ok: false, error: "El nombre no puede quedar vacío." };
  if (avatar_url && !avatar_url.startsWith("/media/")) return { ok: false, error: "Foto inválida." };
  const { error } = await staff.backend
    .from("profiles")
    .update({ display_name, bio: bio || null, avatar_url: avatar_url || null })
    .eq("id", staff.user.id);
  if (error) return { ok: false, error: traducir(error.message) };
  revalidatePath("/panel/perfil");
  revalidar();
  return { ok: true };
}

function revalidar(slug?: string) {
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/nota/${slug}`);
  revalidatePath("/panel");
}

function traducir(msg: string) {
  if (msg.includes("row-level security")) return "No tienes permiso para hacer este cambio.";
  return msg;
}
