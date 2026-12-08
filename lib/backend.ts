import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { Database } from "./db.types";

let client: ReturnType<typeof createClient<Database>> | undefined;

// Cliente del navegador. sessionStore: "cookie" guarda la sesión en una cookie del
// propio dominio del sitio, así el servidor también puede leerla.
export function backend() {
  client ??= createClient<Database>(
    process.env.AMPLIFY_BACKEND_URL!,
    process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
    { auth: { sessionStore: "cookie" } },
  );
  return client;
}

// Marca que el usuario salió hacia la página de ingreso, para completar
// el ingreso cuando vuelva al sitio.
export const SIGN_IN_FLAG = "lp-sign-in-pending";
