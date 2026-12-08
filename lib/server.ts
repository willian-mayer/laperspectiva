import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { Database } from "./db.types";
import type { Role } from "./types";

const backendUrl = process.env.AMPLIFY_BACKEND_URL!;
const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;

export type Backend = ReturnType<typeof createClient<Database>>;

// Cliente anónimo (lectores): la base solo le deja ver lo publicado.
// sessionStore "memory": en el servidor no hay sesión que buscar para los lectores.
let anon: Backend | undefined;
export function publicBackend(): Backend {
  anon ??= createClient<Database>(backendUrl, publishableKey, { auth: { sessionStore: "memory" } });
  return anon;
}

// Lee la sesión de la cookie de este request. Devuelve null si no hay sesión.
export async function getSession() {
  await connection();
  const auth = createServerAuth({
    baseUrl: `${backendUrl}/auth`,
    publishableKey,
    cookies: await cookies(),
  });
  const { data } = await auth.getSession();
  const session = data.session;
  if (!session) return null;
  const backend = createClient<Database>(backendUrl, publishableKey, {
    webTokenProvider: () => session.access_token,
  });
  return { user: session.user, backend };
}

export type Staff = {
  user: { id: string; email?: string; name?: string };
  backend: Backend;
  role: Role;
  displayName: string;
};

// Para las páginas y acciones del panel. Sin sesión → a /ingresar.
// Con sesión pero sin invitación → a /panel/sin-acceso.
export async function requireStaff(): Promise<Staff> {
  const s = await getSession();
  if (!s) redirect("/ingresar");
  const staff = await loadStaff(s.user, s.backend);
  if (!staff) redirect("/panel/sin-acceso");
  return staff;
}

export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== "admin") redirect("/panel");
  return staff;
}

// Igual que requireStaff, pero sin redirigir (para route handlers).
export async function getStaff(): Promise<Staff | null> {
  const s = await getSession();
  if (!s) return null;
  return loadStaff(s.user, s.backend);
}

async function loadStaff(user: Staff["user"], backend: Backend): Promise<Staff | null> {
  // Si es su primer ingreso, reclama la invitación (o queda admin si es el primero del sitio).
  let { data: profile } = await backend
    .from("profiles")
    .select("role, display_name, active")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) {
    const { data: claimed } = await backend.rpc("claim_invitation");
    if (!claimed) return null;
    ({ data: profile } = await backend
      .from("profiles")
      .select("role, display_name, active")
      .eq("id", user.id)
      .maybeSingle());
    if (!profile) return null;
  }
  if (!profile.active) return null;
  return { user, backend, role: profile.role as Role, displayName: profile.display_name };
}
