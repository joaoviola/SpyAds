// A porta da Cloudflare: recebe cada pedido e passa-o ao site, que corre num contentor.
import { Container } from "@cloudflare/containers"
import { env as chaves } from "cloudflare:workers"

const E = chaves as unknown as Record<string, string>
const passa = (l: string[]) => Object.fromEntries(l.filter((k) => E[k]).map((k) => [k, E[k]]))

export class Site extends Container {
  defaultPort = 3000
  sleepAfter = "15m"
  envVars = { CASA: "cloudflare", ...passa(["DATABASE_URL", "CHAVE_MESTRA", "CRON_SECRET", "MODELO_IA"]) }
}

type Env = { SITE: DurableObjectNamespace<Site>; CRON_SECRET: string }
/** O endereço de quem visita só pode vir da Cloudflare: o que o visitante escrever nestes cabeçalhos deita-se fora. */
function limpo(r: Request) {
  const h = new Headers(r.headers), cf = r.cf as { country?: string; city?: string } | undefined
  for (const k of [...h.keys()]) if (/^(x-real-ip|x-forwarded-|x-casa-|x-vercel-|forwarded$)/i.test(k)) h.delete(k)
  h.set("x-real-ip", r.headers.get("cf-connecting-ip") ?? ""); h.set("x-casa-pais", cf?.country ?? ""); h.set("x-casa-cidade", encodeURIComponent(cf?.city ?? "")); h.set("x-forwarded-proto", "https")
  return new Request(r, { headers: h, redirect: "manual" })
}
const site = (env: Env) => env.SITE.get(env.SITE.idFromName("site"))
export default {
  fetch: (r: Request, env: Env) => site(env).fetch(limpo(r)),
  // A ronda diária, à mesma hora que na Vercel.
  async scheduled(_: unknown, env: Env) { const r = await site(env).fetch(new Request("https://site.interno/api/agenda", { headers: { authorization: `Bearer ${env.CRON_SECRET}` } })); if (!r.ok) throw new Error(`ronda ${r.status}`) },
}
