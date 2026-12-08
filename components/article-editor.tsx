"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { saveArticle, type ArticleInput } from "@/app/panel/actions";
import { importDocx } from "@/lib/docx-import";
import { pickImage, uploadImage } from "@/lib/upload-client";
import { STATUS_LABEL, type Kind, type Role, type Status } from "@/lib/types";

type Section = { id: number; name: string };

export type EditorArticle = Omit<ArticleInput, "id"> & { id?: number; slug?: string };

export function ArticleEditor({
  initial,
  sections,
  role,
}: {
  initial: EditorArticle;
  sections: Section[];
  role: Role;
}) {
  const router = useRouter();
  const isAdmin = role === "admin";
  const [id, setId] = useState(initial.id);
  const [title, setTitle] = useState(initial.title);
  const [subtitle, setSubtitle] = useState(initial.subtitle);
  const [sectionId, setSectionId] = useState<number | null>(initial.section_id);
  const [kind, setKind] = useState<Kind>(role === "columnista" ? "columna" : initial.kind);
  const [cover, setCover] = useState<string | null>(initial.cover_url);
  const [caption, setCaption] = useState(initial.cover_caption);
  const [featured, setFeatured] = useState(initial.featured);
  const [status, setStatus] = useState<Status>(initial.status);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, startSaving] = useTransition();
  const docxInput = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder: "Escribe la nota aquí, o importa un documento .docx…" }),
    ],
    content: initial.body_html,
    onUpdate: () => setDirty(true),
  });

  // Aviso al salir con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function touched<T>(set: (v: T) => void) {
    return (v: T) => {
      set(v);
      setDirty(true);
    };
  }

  async function withBusy(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setMessage({ type: "err", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  }

  async function onImportDocx(file: File) {
    if (!editor) return;
    if (!editor.isEmpty && !confirm("Importar reemplaza el texto actual de la nota. ¿Continuar?")) return;
    await withBusy("Leyendo el documento…", async () => {
      const result = await importDocx(file, (m) => setBusy(m));
      editor.commands.setContent(result.html);
      if (result.title && !title.trim()) setTitle(result.title);
      setDirty(true);
      setMessage({
        type: "ok",
        text: `Documento importado${result.warnings ? ` (con ${result.warnings} detalles de formato que no se pudieron copiar)` : ""}. Revisa el texto antes de guardar.`,
      });
    });
  }

  async function onCover() {
    const file = await pickImage();
    if (file) await withBusy("Subiendo portada…", async () => touched(setCover)(await uploadImage(file)));
  }

  function save(nextStatus: Status) {
    if (!editor) return;
    startSaving(async () => {
      setMessage(null);
      const r = await saveArticle({
        id,
        title,
        subtitle,
        body_html: editor.getHTML(),
        cover_url: cover,
        cover_caption: caption,
        section_id: sectionId,
        kind,
        status: nextStatus,
        featured,
      });
      if (!r.ok) {
        setMessage({ type: "err", text: r.error });
        return;
      }
      setStatus(nextStatus);
      setDirty(false);
      const texts: Record<Status, string> = {
        borrador: "Borrador guardado.",
        revision: "Enviada a revisión. El administrador la revisará para publicarla.",
        publicado: "¡Publicada! Ya está en el sitio.",
      };
      setMessage({ type: "ok", text: texts[nextStatus] });
      if (!id && r.id) {
        setId(r.id);
        router.replace(`/panel/notas/${r.id}`);
      } else {
        router.refresh();
      }
      if (nextStatus === "publicado" && !isAdmin) router.push("/panel");
    });
  }

  const locked = !isAdmin && status === "publicado";

  return (
    <div className="editor-layout">
      <div className="editor-paper">
        <input
          className="input title-input"
          placeholder="Título de la nota"
          value={title}
          maxLength={200}
          onChange={(e) => touched(setTitle)(e.target.value)}
        />
        <input
          className="input sub-input"
          placeholder="Bajada (resumen en una o dos líneas)"
          value={subtitle}
          maxLength={400}
          onChange={(e) => touched(setSubtitle)(e.target.value)}
        />
        <Toolbar
          editor={editor}
          onImage={async () => {
            const file = await pickImage();
            if (file && editor)
              await withBusy("Subiendo imagen…", async () => {
                const src = await uploadImage(file);
                editor.chain().focus().setImage({ src, alt: "" }).run();
              });
          }}
          onDocx={() => docxInput.current?.click()}
        />
        <input
          ref={docxInput}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) onImportDocx(f);
          }}
        />
        <EditorContent editor={editor} />
      </div>

      <aside className="stack">
        {message && <div className={`notice ${message.type}`} style={{ margin: 0 }}>{message.text}</div>}
        {busy && <div className="notice" style={{ margin: 0 }}>{busy}</div>}

        <div className="box stack">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>Estado</strong>
            <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>
          </div>
          {locked ? (
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>Esta nota ya está publicada. Pide al administrador cualquier cambio.</p>
          ) : (
            <>
              <button className="button-secondary" disabled={saving || !!busy} onClick={() => save("borrador")}>
                Guardar borrador
              </button>
              {isAdmin ? (
                <button className="button" disabled={saving || !!busy} onClick={() => save("publicado")}>
                  {status === "publicado" ? "Guardar cambios" : "Publicar"}
                </button>
              ) : (
                <button className="button" disabled={saving || !!busy} onClick={() => save("revision")}>
                  Enviar a revisión
                </button>
              )}
            </>
          )}
          {id && status === "publicado" && initial.slug && (
            <a className="text-button" href={`/nota/${initial.slug}`} target="_blank">Ver en el sitio ↗</a>
          )}
          {dirty && <span className="muted" style={{ fontSize: 13 }}>Cambios sin guardar</span>}
        </div>

        <div className="box">
          <div className="field">
            <label htmlFor="section">Sección</label>
            <select
              id="section"
              className="select"
              value={sectionId ?? ""}
              onChange={(e) => touched(setSectionId)(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">Sin sección</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          {role !== "columnista" && (
            <div className="field">
              <label htmlFor="kind">Tipo</label>
              <select id="kind" className="select" value={kind} onChange={(e) => touched(setKind)(e.target.value as Kind)}>
                <option value="noticia">Noticia</option>
                <option value="columna">Columna de opinión</option>
              </select>
            </div>
          )}
          {isAdmin && (
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14 }}>
              <input type="checkbox" checked={featured} onChange={(e) => touched(setFeatured)(e.target.checked)} />
              Nota principal de la portada
            </label>
          )}
        </div>

        <div className="box">
          <strong style={{ display: "block", marginBottom: 10 }}>Imagen de portada</strong>
          <div className="cover-drop" onClick={onCover} role="button" tabIndex={0}>
            {cover ? <img src={cover} alt="" /> : null}
            {cover ? "Cambiar imagen" : "Elegir imagen (JPG, PNG o WebP)"}
          </div>
          {cover && (
            <>
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="caption">Epígrafe / crédito</label>
                <input id="caption" className="input" value={caption} maxLength={300} onChange={(e) => touched(setCaption)(e.target.value)} placeholder="Foto: …" />
              </div>
              <button className="text-button" onClick={() => touched(setCover)(null)}>Quitar portada</button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function Toolbar({ editor, onImage, onDocx }: { editor: Editor | null; onImage: () => void; onDocx: () => void }) {
  if (!editor) return <div className="toolbar" />;
  const b = (label: string, title: string, active: boolean, run: () => void) => (
    <button type="button" title={title} className={active ? "on" : ""} onMouseDown={(e) => e.preventDefault()} onClick={run}>
      {label}
    </button>
  );
  const c = () => editor.chain().focus();
  return (
    <div className="toolbar">
      {b("B", "Negrita", editor.isActive("bold"), () => c().toggleBold().run())}
      {b("I", "Cursiva", editor.isActive("italic"), () => c().toggleItalic().run())}
      {b("U", "Subrayado", editor.isActive("underline"), () => c().toggleUnderline().run())}
      <span className="sep" />
      {b("Título", "Subtítulo grande", editor.isActive("heading", { level: 2 }), () => c().toggleHeading({ level: 2 }).run())}
      {b("Subtítulo", "Subtítulo chico", editor.isActive("heading", { level: 3 }), () => c().toggleHeading({ level: 3 }).run())}
      {b("“ Cita", "Cita", editor.isActive("blockquote"), () => c().toggleBlockquote().run())}
      {b("• Lista", "Lista", editor.isActive("bulletList"), () => c().toggleBulletList().run())}
      {b("1. Lista", "Lista numerada", editor.isActive("orderedList"), () => c().toggleOrderedList().run())}
      <span className="sep" />
      {b("Enlace", "Insertar enlace", editor.isActive("link"), () => {
        const prev = editor.getAttributes("link").href as string | undefined;
        const url = prompt("Dirección del enlace (deja vacío para quitarlo):", prev ?? "https://");
        if (url === null) return;
        if (!url.trim() || url.trim() === "https://") c().extendMarkRange("link").unsetLink().run();
        else c().extendMarkRange("link").setLink({ href: url.trim() }).run();
      })}
      {b("Imagen", "Insertar imagen", false, onImage)}
      {b("Línea", "Separador", false, () => c().setHorizontalRule().run())}
      <span className="sep" />
      {b("↶", "Deshacer", false, () => c().undo().run())}
      {b("↷", "Rehacer", false, () => c().redo().run())}
      <span className="sep" />
      {b("Importar .docx", "Importar un documento de Word", false, onDocx)}
    </div>
  );
}
