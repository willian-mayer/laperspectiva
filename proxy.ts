import { NextResponse, type NextRequest } from "next/server";
import { createServerAuth, getSessionCookie } from "@aws-amplifygen3/auth-js/server";

const authUrl = `${process.env.AMPLIFY_BACKEND_URL}/auth`;
const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;

// Se ejecuta antes de /panel. No decide el acceso (eso lo hacen la página y la
// seguridad de la base); solo manda a /ingresar a quien no tiene cookie de sesión.
export async function proxy(request: NextRequest) {
  if (!getSessionCookie(request, { baseUrl: authUrl })) {
    return NextResponse.redirect(new URL("/ingresar", request.url));
  }

  const response = NextResponse.next();

  // Reading the session can extend it. Server Components can't set cookies, so
  // write the updated session cookies here. Only on full page loads: writing them
  // on a prefetch, client-side navigation or form submission can hand the browser
  // an older session after the user signed in or out.
  if (request.method === "GET" && request.headers.get("sec-fetch-dest") === "document") {
    const auth = createServerAuth({
      baseUrl: authUrl,
      publishableKey,
      cookies: request.cookies,
      setCookies: (cookies) => {
        for (const cookie of cookies) {
          response.cookies.set(cookie.name, cookie.value, cookie.options);
        }
      },
    });
    await auth.getSession();
  }

  return response;
}

export const config = {
  matcher: ["/panel/:path*"],
};
