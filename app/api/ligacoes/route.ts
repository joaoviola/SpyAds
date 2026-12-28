import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { guardarSegredo } from "@/lib/cofre"
import { gravar, q } from "@/lib/db"
import { metaMundial } from "@/lib/fontes/mundial"
import { ligarMeta, metaOficial, tiktokOficial } from "@/lib/fontes/oficial"
import { PAISES } from "@/lib/regioes"
import { perguntar } from "@/lib/ia"
import { juntar } from "@/lib/ads"
export const maxDuration = 60
const k = z.string().trim().max(1000).default("")
const NOMES: Record<string, string[]> = { mundial: ["mundial"], meta: ["meta", "meta_secret"], tiktok: ["tiktok_key", "tiktok_secret"], ia: ["ia"], deploy: ["deploy"] }
export const POST = rota(z.object({ acao: z.enum(["guardar", "testar", "apagar", "limites"]), fonte: z.enum(["mundial", "meta", "tiktok", "ia", "deploy"]).optional(), a: k, b: k, c: k, limite: z.coerce.number().int().min(0).max(5000).optional(), membro: z.coerce.number().int().min(0).max(5000).optional(), automaticas: z.coerce.number().int().min(0).max(40).optional(), locais: z.array(z.string()).max(8).optional(), extra: z.array(z.string()).max(8).optional() }), async (d) => {
  if (d.acao === "limites") { const bons = (l: string[]) => l.filter((x) => x in PAISES); if (d.limite != null) await gravar("limite_diario", d.limite); if (d.membro != null) await gravar("limite_membro", d.membro); if (d.automaticas != null) await gravar("automaticas", d.automaticas); if (d.locais) { if (!bons(d.locais).length) throw new Aviso("Escolha pelo menos um país local."); await gravar("paises_locais", bons(d.locais)) } if (d.extra) await gravar("paises_extra", bons(d.extra)); return }
  if (!d.fonte) throw new Aviso("Falta dizer qual é a ligação.")
  if (d.acao === "apagar") { await q("delete from segredos where nome = any($1)", [NOMES[d.fonte]]); return }
  if (d.acao === "guardar") {
    if (d.fonte === "meta") { if (!d.c) throw new Aviso("Falta o acesso (token)."); await ligarMeta(d.a, d.b, d.c) }
    else if (d.fonte === "tiktok") { if (!d.a || !d.b) throw new Aviso("Faltam as duas chaves."); await guardarSegredo("tiktok_key", d.a); await guardarSegredo("tiktok_secret", d.b) }
    else { if (!d.a) throw new Aviso("Falta a chave."); if (d.fonte === "deploy" && !/^https:\/\/api\.vercel\.com\/v1\/integrations\/deploy\/[\w/-]+$/.test(d.a)) throw new Aviso("Isso não é um Deploy Hook da Vercel. Começa por https://api.vercel.com/v1/integrations/deploy/"); await guardarSegredo(d.fonte, d.a) }
  }
  if (d.fonte === "deploy") return { mensagem: "Guardado." }
  if (d.fonte === "ia") { await perguntar("Responde só: ok", [{ type: "text", text: "Teste" }], 10); return { mensagem: "A IA respondeu." } }
  const r = await (d.fonte === "mundial" ? metaMundial({ q: "entrega", pais: "AO" }) : d.fonte === "meta" ? metaOficial({ q: "curso", pais: "PT" }) : tiktokOficial({ q: "coffee", paginas: 1 })).catch((e) => { throw e instanceof Aviso && e.tecnico && e.status !== 428 ? new Aviso(e.tecnico, e.status) : e }); if (d.fonte === "meta") await q("update segredos set info = info - 'espera' where nome = 'meta'"); if (d.fonte !== "tiktok") await juntar(r.ads)
  if (d.fonte === "tiktok") return { mensagem: `Funciona. O TikTok respondeu com ${r.ads.length} anúncios. Abra o Painel: a biblioteca enche-se sozinha.` }
  return { mensagem: `Funciona. Trouxe ${r.ads.length} anúncios${d.fonte === "mundial" ? " de Angola" : ""}.` }
}, { dono: true })
