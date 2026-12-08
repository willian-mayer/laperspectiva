import { requireAdmin } from "@/lib/server";
import { formatDate } from "@/lib/format";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { InviteForm, MemberActions, RevokeButton } from "./team-forms";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const staff = await requireAdmin();
  const [{ data: members }, { data: invites }] = await Promise.all([
    staff.backend.from("profiles").select("id, display_name, role, active, created_at").order("created_at"),
    staff.backend.from("invitations").select("email, display_name, role, invited_at, claimed_by").order("invited_at", { ascending: false }),
  ]);
  const emailById = new Map((invites ?? []).filter((i) => i.claimed_by).map((i) => [i.claimed_by!, i.email]));
  const pending = (invites ?? []).filter((i) => !i.claimed_by);

  return (
    <>
      <h1>Equipo de redacción</h1>

      <div className="box">
        <h2 style={{ marginTop: 0 }}>Invitar a alguien</h2>
        <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
          Escribe su email y su rol. Después envíale el enlace <strong>/ingresar</strong> del sitio: al crear su cuenta con ese
          mismo email, entra directo a la redacción con el rol que elegiste.
        </p>
        <InviteForm />
      </div>

      {pending.length > 0 && (
        <>
          <h2>Invitaciones pendientes</h2>
          <table className="table">
            <thead>
              <tr><th>Nombre</th><th>Email</th><th>Rol</th><th className="hide-sm">Invitado</th><th></th></tr>
            </thead>
            <tbody>
              {pending.map((i) => (
                <tr key={i.email}>
                  <td>{i.display_name}</td>
                  <td>{i.email}</td>
                  <td>{ROLE_LABEL[i.role as Role]}</td>
                  <td className="hide-sm muted">{formatDate(i.invited_at)}</td>
                  <td style={{ textAlign: "right" }}><RevokeButton email={i.email} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2>Miembros</h2>
      <table className="table">
        <thead>
          <tr><th>Nombre</th><th className="hide-sm">Email</th><th>Rol</th><th className="hide-sm">Desde</th><th></th></tr>
        </thead>
        <tbody>
          {(members ?? []).map((m) => (
            <tr key={m.id} style={m.active ? undefined : { opacity: 0.55 }}>
              <td>
                {m.display_name}
                {m.id === staff.user.id && <span className="muted"> (tú)</span>}
                {!m.active && <span className="badge" style={{ marginLeft: 8 }}>De baja</span>}
              </td>
              <td className="hide-sm">{emailById.get(m.id) ?? "—"}</td>
              <td><span className={`badge ${m.role === "admin" ? "admin" : ""}`}>{ROLE_LABEL[m.role as Role]}</span></td>
              <td className="hide-sm muted">{formatDate(m.created_at)}</td>
              <td style={{ textAlign: "right" }}>
                {m.id !== staff.user.id && <MemberActions id={m.id} role={m.role as Role} active={m.active} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
