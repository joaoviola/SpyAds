import { q } from "@/lib/db"
import { derivar, resumo } from "@/lib/cofre"
import { NUVEM, endereco, lugar } from "@/lib/casa"
import { createGuardian, type Guardian } from "./guardiao"

let feito: Guardian | undefined
const COOKIES = /(?:^|;\s*)(?:__Host-)?farejo=([^;]+)/
const criar = () => (feito ??= createGuardian({
  q, secret: derivar("guardiao").toString("hex"),
  // x-real-ip é escrito pela Vercel ou, na Cloudflare, pela porta (cloudflare/porta.ts).
  ip: (r) => (NUVEM ? endereco(r.headers) : "127.0.0.1"),
  place: (r) => lugar(r.headers),
  isOwner: async (r) => { const t = COOKIES.exec(r.headers.get("cookie") ?? "")?.[1]; return !!t && (await q("select 1 from sessoes s join contas c on c.id = s.conta where s.chave = $1 and s.expira > now() and c.ativa and c.papel = 'dono'", [resumo(t)])).length > 0 },
  open: /^\/p\//, keyed: /^\/api\/(extensao|agenda|pulso)(\/|$)/, doors: /^\/(entrar|instalar|convite)(\/|$)/, secretPaths: ["p", "convite", "ligar"],
  name: "Farejo", timezone: "Africa/Luanda",
}))
/** Só se cria no primeiro pedido, para o site se poder construir sem chaves. */
export const guardian = new Proxy({} as Guardian, { get: (_, k) => (criar() as any)[k] })
