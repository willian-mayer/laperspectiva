import { FilterXSS, escapeAttrValue } from "xss";

// Limpia el HTML del editor (o de un .docx importado) antes de guardarlo:
// solo deja etiquetas de texto, enlaces e imágenes.
// (Usa "xss", que no depende de postcss: así funciona bien en el hosting de Amplify.)

const cell = ["colspan", "rowspan"];
const filter = new FilterXSS({
  whiteList: {
    p: [], br: [], h2: [], h3: [], h4: [], strong: [], b: [], em: [], i: [], u: [], s: [],
    blockquote: [], ul: [], ol: [], li: [], hr: [], figure: [], figcaption: [],
    table: [], thead: [], tbody: [], tr: [], th: cell, td: cell, code: [], pre: [],
    a: ["href", "target", "rel"],
    img: ["src", "alt", "title"],
  },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style", "iframe", "object", "embed"],
  onTag(tag, html, info) {
    // Las imágenes solo pueden venir del propio sitio (/media/...) o de https.
    if (tag === "img" && !info.isClosing) {
      const src = /\ssrc\s*=\s*"([^"]*)"/i.exec(html)?.[1] ?? "";
      if (!/^(https:\/\/|\/media\/)/.test(src)) return "";
    }
  },
  onTagAttr(tag, name, value) {
    if (tag === "a" && name === "href") {
      if (!/^(https?:|mailto:)/i.test(value.trim())) return "";
      return `href="${escapeAttrValue(value.trim())}" target="_blank" rel="noopener noreferrer"`;
    }
    if (tag === "a" && (name === "target" || name === "rel")) return ""; // los pone el href
  },
});

export function cleanArticleHtml(html: string) {
  // Los títulos H1 dentro de la nota pasan a H2 (el H1 es el título de la nota).
  const normalized = html.replace(/<(\/?)h1(\s|>)/gi, "<$1h2$2");
  return filter.process(normalized);
}