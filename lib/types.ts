export type Role = "admin" | "periodista" | "columnista";
export type Status = "borrador" | "revision" | "publicado";
export type Kind = "noticia" | "columna";

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrador",
  periodista: "Periodista",
  columnista: "Columnista",
};

export const STATUS_LABEL: Record<Status, string> = {
  borrador: "Borrador",
  revision: "En revisión",
  publicado: "Publicado",
};

// Campos que se muestran en tarjetas de notas.
export const CARD_FIELDS =
  "id, slug, kind, title, subtitle, cover_url, published_at, featured, sections(name, slug), profiles(id, display_name, role)" as const;

export type ArticleCard = {
  id: number;
  slug: string;
  kind: string;
  title: string;
  subtitle: string | null;
  cover_url: string | null;
  published_at: string | null;
  featured: boolean;
  sections: { name: string; slug: string } | null;
  profiles: { id: string; display_name: string; role: string } | null;
};
