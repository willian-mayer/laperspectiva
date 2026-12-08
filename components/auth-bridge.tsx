"use client";

import { useEffect } from "react";
import { backend, SIGN_IN_FLAG } from "@/lib/backend";

// Al volver de la página de ingreso de Amplify, el usuario llega a la raíz del
// sitio con un código de un solo uso. Este componente deja que el SDK lo canjee
// por una sesión y luego lleva al panel. No muestra nada.
export function AuthBridge() {
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const returning = params.has("amplifygen3_code") || sessionStorage.getItem(SIGN_IN_FLAG) === "1";
    if (!returning) return;
    backend()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) {
          sessionStorage.removeItem(SIGN_IN_FLAG);
          if (!location.pathname.startsWith("/panel")) location.replace("/panel");
        }
      });
  }, []);
  return null;
}
