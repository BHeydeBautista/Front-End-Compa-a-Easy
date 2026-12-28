import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Cookies de NextAuth, con o sin prefijo y partidas en trozos (".0", ".1").
const AUTH_COOKIE = /^(?:__Secure-|__Host-)?next-auth\./;

// Borra solo las que trae el navegador: Vercel rechaza respuestas con
// encabezados muy grandes. NextAuth las crea todas en "/" y sin dominio.
function clearNextAuthCookies(req: NextRequest, res: NextResponse) {
  const isSecureRequest =
    req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";

  for (const { name } of req.cookies.getAll()) {
    if (!AUTH_COOKIE.test(name)) continue;
    res.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureRequest || name.startsWith("__"),
    });
  }
}

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  clearNextAuthCookies(req, res);
  return res;
}

export async function GET(req: NextRequest) {
  const home = new URL("/", req.url);
  let target = home;
  try {
    target = new URL(req.nextUrl.searchParams.get("next") || "/", req.url);
  } catch {
    // dirección inválida: al inicio
  }
  // Solo direcciones de esta misma página.
  const res = NextResponse.redirect(target.origin === home.origin ? target : home);
  clearNextAuthCookies(req, res);
  return res;
}
