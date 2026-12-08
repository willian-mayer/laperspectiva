import type { Metadata } from "next";
import { AuthBridge } from "@/components/auth-bridge";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "La Perspectiva", template: "%s · La Perspectiva" },
  description: "Noticias, análisis y opinión.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>
        <AuthBridge />
        {children}
      </body>
    </html>
  );
}
