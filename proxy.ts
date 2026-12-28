import { semChaves } from "@/lib/sigilo"
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"
import { guardian } from "@/lib/guardiao/meu"

export async function proxy(req: NextRequest, event: NextFetchEvent) {
  let c = ""
  // Se o guardião não puder trabalhar (falta uma chave, base em baixo), o site continua: cada página confirma a sessão por si.
  try { const no = await guardian.handle(req, (p) => event.waitUntil(p)); if (no) return no; c = guardian.setCookie(req) } catch (e) { console.error("guardião", semChaves(e instanceof Error ? e.message : "")) }
  // Atalho para quem não tem sessão. Quem decide mesmo é soDono(), em cada página, e rota(), em cada pedido.
  const cam = req.nextUrl.pathname
  if (!/^\/(api|p|entrar|instalar|convite|guardiao|privacidade|termos|eliminar-dados)(\/|$)/.test(cam) && !req.cookies.has("farejo") && !req.cookies.has("__Host-farejo")) { const u = new URL("/entrar", req.url); if (cam !== "/") u.searchParams.set("volta", (cam + req.nextUrl.search).slice(0, 1500)); return NextResponse.redirect(u) }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64"), dev = process.env.NODE_ENV === "development"
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`
  const h = new Headers(req.headers); h.set("x-nonce", nonce); h.set("content-security-policy", csp)
  const res = NextResponse.next({ request: { headers: h } }); res.headers.set("Content-Security-Policy", csp); if (c) res.headers.append("Set-Cookie", c)
  return res
}
export const config = { matcher: ["/((?!_next/static|_next/image|icone\\.svg|icone/|manifest\\.webmanifest|sw\\.js|fora\\.html|loja/|farejo-extensao\\.zip).*)"] }
