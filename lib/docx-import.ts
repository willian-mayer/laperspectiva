import { uploadImage } from "./upload-client";

// Convierte un .docx (Word / Google Docs descargado como Word) a HTML para el editor.
// Las imágenes del documento se suben al sitio. Si el documento empieza con un
// "Título" o "Título 1", se usa como título de la nota.
export async function importDocx(file: File, onProgress?: (msg: string) => void) {
  const { default: mammoth } = await import("mammoth");
  let images = 0;
  const result = await mammoth.convertToHtml(
    { arrayBuffer: await file.arrayBuffer() },
    {
      styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Título'] => h1:fresh", "p[style-name='Subtitle'] => h3:fresh"],
      convertImage: mammoth.images.imgElement(async (image) => {
        images++;
        onProgress?.(`Subiendo imagen ${images}…`);
        const base64 = await image.read("base64");
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const url = await uploadImage(new Blob([bytes], { type: image.contentType }));
        return { src: url };
      }),
    },
  );

  const doc = new DOMParser().parseFromString(result.value, "text/html");
  let title = "";
  const first = doc.body.firstElementChild;
  if (first && first.tagName === "H1") {
    title = first.textContent?.trim() ?? "";
    first.remove();
  }
  // El resto de títulos H1 pasan a ser subtítulos (H2) dentro de la nota.
  doc.body.querySelectorAll("h1").forEach((h) => {
    const h2 = doc.createElement("h2");
    h2.innerHTML = h.innerHTML;
    h.replaceWith(h2);
  });
  // Quita párrafos vacíos que deja Word.
  doc.body.querySelectorAll("p").forEach((p) => {
    if (!p.textContent?.trim() && !p.querySelector("img")) p.remove();
  });
  return { title, html: doc.body.innerHTML, warnings: result.messages.filter((m) => m.type === "warning").length };
}
