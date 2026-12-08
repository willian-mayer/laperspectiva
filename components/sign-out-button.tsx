"use client";

import { backend } from "@/lib/backend";

// La sesión vive en el navegador (SDK de Amplify), así que se cierra desde aquí.
export function SignOutButton({ className = "text-button" }: { className?: string }) {
  async function signOut() {
    await backend().auth.signOut();
    location.replace("/");
  }
  return (
    <button className={className} onClick={signOut} style={className === "text-button" ? { color: "#d9dbe0" } : undefined}>
      Cerrar sesión
    </button>
  );
}
