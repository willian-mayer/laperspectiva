"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { backend, SIGN_IN_FLAG } from "@/lib/backend";

// Ingreso del equipo de redacción, con las páginas de ingreso de Amplify (en español).
export default function SignInPage() {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    backend()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) location.replace("/panel");
        else setChecking(false);
      });
  }, []);

  function go(page?: "sign-up") {
    sessionStorage.setItem(SIGN_IN_FLAG, "1");
    location.assign(
      backend().auth.hostedSignInUrl({ redirectUri: `${location.origin}/panel`, page, lang: "es" }),
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link href="/" className="logo">
          La <span>Perspectiva</span>
        </Link>
        <p className="muted">Acceso para la redacción</p>
        {checking ? (
          <p className="muted">Verificando sesión…</p>
        ) : (
          <>
            <div className="actions">
              <button className="button" onClick={() => go()}>Ingresar</button>
              <button className="button-secondary" onClick={() => go("sign-up")}>Crear mi cuenta</button>
            </div>
            <p className="muted" style={{ fontSize: 13, marginTop: 20 }}>
              Para crear tu cuenta necesitas una invitación del administrador. Usa el mismo email con el que te invitaron.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
