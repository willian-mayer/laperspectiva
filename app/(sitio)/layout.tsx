import Link from "next/link";
import { getSections } from "@/lib/queries";
import { todayLong } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const sections = await getSections();
  return (
    <>
      <div className="topbar">
        <div className="wrap">
          <span>{todayLong()}</span>
          <Link href="/ingresar">Redacción</Link>
        </div>
      </div>
      <header className="masthead">
        <Link href="/" className="logo">
          La <span>Perspectiva</span>
        </Link>
        <div className="tagline">Noticias, análisis y opinión</div>
      </header>
      <nav className="sections-nav" aria-label="Secciones">
        <ul>
          <li><Link href="/">Portada</Link></li>
          {sections.map((s) => (
            <li key={s.id}>
              <Link href={`/seccion/${s.slug}`}>{s.name}</Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
      <footer className="footer">
        <div className="wrap">
          <div>
            <div className="logo">La Perspectiva</div>
            <div>© {new Date().getFullYear()} La Perspectiva. Todos los derechos reservados.</div>
          </div>
          <div>
            <Link href="/ingresar">Acceso redacción</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
