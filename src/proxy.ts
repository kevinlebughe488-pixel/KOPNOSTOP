import { NextResponse, type NextRequest } from "next/server";

/**
 * Premier filtre (confort) : sans cookie de session, toute URL /admin renvoie vers la connexion.
 * La VRAIE vérification (session valide en base) est faite par requireAdmin() dans chaque page
 * et chaque action serveur : un cookie présent mais faux ou expiré ne donne accès à rien.
 */
const SESSION_COOKIE = "kns_admin";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
