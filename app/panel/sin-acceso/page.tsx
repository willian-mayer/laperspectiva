import { SignOutButton } from "@/components/sign-out-button";

export default function NoAccess() {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="logo">
          La <span>Perspectiva</span>
        </div>
        <h2 style={{ fontFamily: "var(--serif)" }}>Tu cuenta no tiene acceso</h2>
        <p className="muted">
          Para entrar a la redacción, el administrador tiene que invitarte con el mismo email con el que creaste tu
          cuenta. Si ya te invitó, revisa que el email coincida.
        </p>
        <div className="actions">
          <SignOutButton className="button-secondary" />
        </div>
      </div>
    </main>
  );
}
