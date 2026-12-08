"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { updateMyProfile } from "../../actions";
import { Avatar } from "@/components/article-card";
import { pickImage, uploadImage } from "@/lib/upload-client";

export function ProfileForm({ id, name, bio, avatar }: { id: string; name: string; bio: string; avatar: string }) {
  const [photo, setPhoto] = useState(avatar);
  const [displayName, setDisplayName] = useState(name);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  async function changePhoto() {
    const f = await pickImage();
    if (!f) return;
    try {
      setPhoto(await uploadImage(f));
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "No se pudo subir la foto" });
    }
  }

  return (
    <form
      action={(fd) =>
        start(async () => {
          const r = await updateMyProfile(fd);
          setMsg(r.ok ? { ok: true, text: "Perfil actualizado." } : { ok: false, text: r.error });
        })
      }
    >
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 18 }}>
        <Avatar name={displayName || "?"} url={photo || null} size={72} />
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" className="button-secondary" onClick={changePhoto}>Cambiar foto</button>
          {photo && <button type="button" className="text-button" onClick={() => setPhoto("")}>Quitar</button>}
        </div>
      </div>
      <input type="hidden" name="avatar_url" value={photo} />
      <div className="field">
        <label htmlFor="display_name">Nombre (firma)</label>
        <input id="display_name" name="display_name" className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="bio">Biografía breve</label>
        <textarea id="bio" name="bio" className="input" rows={4} defaultValue={bio} maxLength={600} placeholder="Periodista especializada en…" />
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <button className="button" disabled={pending}>Guardar</button>
        <Link href={`/autor/${id}`} target="_blank" className="text-button">Ver mi página de autor ↗</Link>
      </div>
      {msg && <div className={`notice ${msg.ok ? "ok" : "err"}`} style={{ marginTop: 14, marginBottom: 0 }}>{msg.text}</div>}
    </form>
  );
}
