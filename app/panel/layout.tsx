import type { Metadata } from "next";

export const metadata: Metadata = { title: "Redacción", robots: { index: false } };

export default function PanelRoot({ children }: LayoutProps<"/panel">) {
  return <div className="panel">{children}</div>;
}
