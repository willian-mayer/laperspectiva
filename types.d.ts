declare module "mammoth" {
  // Tipos mínimos de mammoth (convierte .docx a HTML en el navegador).
  type Image = { contentType: string; read(encoding: "base64"): Promise<string>; read(): Promise<ArrayBuffer> };
  type ConvertImage = unknown;
  const mammoth: {
    convertToHtml(
      input: { arrayBuffer: ArrayBuffer },
      options?: { convertImage?: ConvertImage; styleMap?: string[] },
    ): Promise<{ value: string; messages: { type: string; message: string }[] }>;
    images: { imgElement(fn: (image: Image) => Promise<{ src: string; alt?: string }>): ConvertImage };
  };
  export default mammoth;
}
