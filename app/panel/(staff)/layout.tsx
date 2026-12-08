import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireStaff } from "@/lib/server";
import { ROLE_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function StaffLayout({ children }: LayoutProps<"/panel">) {
  const staff = await requireStaff();
  return (
    <>
      <header className="panel-bar">
        <div className="wrap">
          <Link href="/panel" className="logo">La Perspectiva</Link>
          <nav>
            <Link href="/panel">Notas</Link>
            <Link href="/panel/notas/nueva">Nueva nota</Link>
            {staff.role === "admin" && <Link href="/panel/equipo">Equipo</Link>}
            <Link href="/panel/perfil">Mi perfil</Link>
            <Link href="/" target="_blank">Ver sitio ↗</Link>
          </nav>
          <div className="who">
            <span>
              {staff.displayName} · {ROLE_LABEL[staff.role]}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="wrap panel-main">{children}</main>
    </>
  );
}
