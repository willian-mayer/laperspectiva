"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeRole, inviteMember, revokeInvitation, setMemberActive } from "../../actions";
import { ROLE_LABEL, type Role } from "@/lib/types";

export function InviteForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();

  return (
    <form
      ref={form}
      className="inline-form"
      action={(fd) =>
        start(async () => {
          const r = await inviteMember(fd);
          if (r.ok) {
            form.current?.reset();
            setMsg({ ok: true, text: "Invitación creada. Envíale el enlace /ingresar del sitio." });
            router.refresh();
          } else setMsg({ ok: false, text: r.error });
        })
      }
    >
      <div className="field" style={{ flex: "1 1 180px" }}>
        <label htmlFor="display_name">Nombre (firma)</label>
        <input id="display_name" name="display_name" className="input" required maxLength={120} placeholder="Ana Pérez" />
      </div>
      <div className="field" style={{ flex: "1 1 220px" }}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" required placeholder="ana@ejemplo.com" />
      </div>
      <div className="field" style={{ flex: "0 1 170px" }}>
        <label htmlFor="role">Rol</label>
        <select id="role" name="role" className="select" defaultValue="periodista">
          <option value="periodista">Periodista</option>
          <option value="columnista">Columnista</option>
          <option value="admin">Administrador</option>
        </select>
      </div>
      <button className="button" disabled={pending}>Invitar</button>
      {msg && <div className={`notice ${msg.ok ? "ok" : "err"}`} style={{ flexBasis: "100%", margin: 0 }}>{msg.text}</div>}
    </form>
  );
}

export function RevokeButton({ email }: { email: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      className="text-button"
      disabled={pending}
      onClick={() =>
        confirm(`¿Cancelar la invitación de ${email}?`) &&
        start(async () => {
          const r = await revokeInvitation(email);
          if (!r.ok) alert(r.error);
          router.refresh();
        })
      }
    >
      Cancelar
    </button>
  );
}

export function MemberActions({ id, role, active }: { id: string; role: Role; active: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) alert(r.error);
      router.refresh();
    });

  return (
    <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <select
        className="select"
        style={{ width: "auto", padding: "5px 8px", fontSize: 13 }}
        value={role}
        disabled={pending || !active}
        aria-label="Cambiar rol"
        onChange={(e) => run(() => changeRole(id, e.target.value as Role))}
      >
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
          <option key={r} value={r}>{ROLE_LABEL[r]}</option>
        ))}
      </select>
      <button
        className="text-button"
        disabled={pending}
        onClick={() =>
          active
            ? confirm("¿Dar de baja a este miembro? Perderá el acceso a la redacción; sus notas publicadas se mantienen.") &&
              run(() => setMemberActive(id, false))
            : run(() => setMemberActive(id, true))
        }
      >
        {active ? "Dar de baja" : "Reactivar"}
      </button>
    </div>
  );
}
