import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link href="/" className="logo">
          La <span>Perspectiva</span>
        </Link>
        <h2 style={{ fontFamily: "var(--serif)" }}>Página no encontrada</h2>
        <p className="muted">La nota que buscas no existe o ya no está publicada.</p>
        <div className="actions">
          <Link href="/" className="button" style={{ justifyContent: "center" }}>Volver a la portada</Link>
        </div>
      </div>
    </main>
  );
}
