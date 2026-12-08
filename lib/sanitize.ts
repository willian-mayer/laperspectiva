import sanitizeHtml from "sanitize-html";

// Limpia el HTML del editor (o de un .docx importado) antes de guardarlo:
// solo deja etiquetas de texto, enlaces e imágenes.
export function cleanArticleHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s",
      "blockquote", "ul", "ol", "li", "a", "img", "hr", "figure", "figcaption",
      "table", "thead", "tbody", "tr", "th", "td", "code", "pre",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowProtocolRelative: false,
    // Las imágenes subidas viven en /media/...
    exclusiveFilter: (frame) =>
      frame.tag === "img" && !/^(https?:\/\/|\/media\/)/.test(frame.attribs.src ?? ""),
    transformTags: {
      h1: "h2",
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
    },
  });
}
