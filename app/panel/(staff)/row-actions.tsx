"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteArticle, setArticleStatus, toggleFeatured } from "../actions";
import type { Status } from "@/lib/types";

export function RowActions(props: {
  id: number;
  slug: string;
  status: Status;
  featured: boolean;
  isAdmin: boolean;
  canDelete: boolean;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, confirmText?: string) {
    if (confirmText && !confirm(confirmText)) return;
    start(async () => {
      const r = await fn();
      if (!r.ok) alert(r.error);
      router.refresh();
    });
  }

  return (
    <div style={{ display: "inline-flex", gap: 2, flexWrap: "wrap", justifyContent: "flex-end" }}>
      {props.status === "publicado" && (
        <a className="text-button" href={`/nota/${props.slug}`} target="_blank">Ver</a>
      )}
      {props.isAdmin && props.status !== "publicado" && (
        <button className="text-button" disabled={pending} onClick={() => run(() => setArticleStatus(props.id, "publicado"))}>
          Publicar
        </button>
      )}
      {props.isAdmin && props.status === "publicado" && (
        <>
          <button className="text-button" disabled={pending} onClick={() => run(() => toggleFeatured(props.id, !props.featured))}>
            {props.featured ? "Quitar de principal" : "Hacer principal"}
          </button>
          <button
            className="text-button"
            disabled={pending}
            onClick={() => run(() => setArticleStatus(props.id, "borrador"), "¿Despublicar esta nota? Dejará de verse en el sitio.")}
          >
            Despublicar
          </button>
        </>
      )}
      {props.canDelete && (
        <button
          className="text-button"
          disabled={pending}
          onClick={() => run(() => deleteArticle(props.id), "¿Borrar esta nota? No se puede deshacer.")}
        >
          Borrar
        </button>
      )}
    </div>
  );
}
