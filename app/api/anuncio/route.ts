import { after } from "next/server"
import { travar } from "@/lib/sessao"
import { z } from "zod"
import { umAd } from "@/lib/ads"
import { exigir, usar } from "@/lib/usar"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { CATEGORIAS, dominioDe, ligacao } from "@/lib/classificar"
import { ler, q } from "@/lib/db"
import { ligadas, uma } from "@/lib/fontes"
import { chaveOferta } from "@/lib/oferta"
import { umaFicha } from "@/lib/fontes/fichas"
import { detalhesMundial, detalhesTikTok } from "@/lib/fontes/mundial"
import { miniaturas } from "@/lib/imagem"
import { PADRAO, nomePais } from "@/lib/regioes"
export const maxDuration = 60
export const POST = rota(z.object({ id: z.string().regex(/^(meta|tiktok):\d{5,25}$/), acao: z.enum(["guardar", "largar", "categoria", "apagar", "pagina", "regioes", "alcance", "esconder", "mostrar"]), pasta: z.string().max(40).nullish(), nota: z.string().max(2000).default(""), valor: z.string().max(80).default("") }), async (d, _req, eu) => {
  if (["pagina", "regioes", "alcance"].includes(d.acao)) { exigir(eu, "pesquisar"); await usar(eu, "pesquisas") }
  const a = await umAd(d.id, eu.id); if (!a) throw new Aviso("Este anúncio já não está na biblioteca.", 404)
  if (d.acao === "guardar") { if (d.pasta && !(await q("select 1 from pastas where id = $1 and conta = $2", [d.pasta, eu.id])).length) throw new Aviso("Essa pasta não existe."); await q("insert into guardados (conta, ad, pasta, nota) values ($4, $1, $2, $3) on conflict (conta, ad) do update set pasta = excluded.pasta, nota = excluded.nota", [d.id, d.pasta || null, d.nota, eu.id]) }
  if (d.acao === "largar") await q("delete from guardados where ad = $1 and conta = $2", [d.id, eu.id])
  // A biblioteca é de todos: só o dono apaga ou muda um anúncio.
  if (["apagar", "categoria"].includes(d.acao) && eu.papel !== "dono") throw new Aviso("Só o dono do sistema pode fazer isto.", 403)
  if (d.acao === "apagar") await q("delete from ads where id = $1", [d.id])
  if (d.acao === "categoria") { if (!(d.valor in CATEGORIAS)) throw new Aviso("Categoria desconhecida."); await q("update ads set categoria = $2 where id = $1", [d.id, d.valor]) }
  if (d.acao === "pagina") { if (a.rede !== "meta" || !/^\d+$/.test(a.anunciante_id)) throw new Aviso("Não sei o número desta página. Abra-a na biblioteca oficial com a extensão ligada."); const r = await uma("meta", { pagina_id: a.anunciante_id, estado: "ativos" }); after(() => miniaturas(r.ids)); return { quantos: r.ids.length, total: r.total } }
  if (d.acao === "esconder") await q("insert into bloqueados (conta, rede, anunciante_id, nome) values ($1, $2, $3, $4) on conflict do nothing", [eu.id, a.rede, a.anunciante_id, a.anunciante])
  if (d.acao === "mostrar") await q("delete from bloqueados where conta = $1 and rede = $2 and anunciante_id = $3", [eu.id, a.rede, a.anunciante_id])
  if (d.acao === "alcance") {
    const L = await ligadas(); if (a.rede === "tiktok" && L.tiktok) { await travar(`ficha:${eu.id}`, 60, 60); await umaFicha(d.id); return { ok: true } }
    if (!L.mundial) throw new Aviso("Para ver o alcance, ligue a fonte mundial em Ligações.", 412)
    if (a.rede === "tiktok") { const { d: x, link, cta } = await detalhesTikTok(d.id.slice(7)), l = ligacao(link); await q("update ads set detalhes = $2, alcance = coalesce($3, alcance), link = coalesce(nullif($4, ''), link), dominio = coalesce(nullif($5, ''), dominio), oferta = coalesce(nullif($6, ''), oferta), cta = coalesce(nullif($7, ''), cta) where id = $1", [d.id, JSON.stringify(x), x.alcance, l, l ? dominioDe(l) : "", l ? chaveOferta(l) : "", cta.slice(0, 60)]); return { alcance: x.alcance } }
    const x = await detalhesMundial(d.id.slice(5)); await q("update ads set detalhes = $2, alcance = coalesce($3, alcance) where id = $1", [d.id, JSON.stringify(x), x.alcance]); return { alcance: x.alcance }
  }
  if (d.acao === "regioes") {
    // Já chegou aos mercados do dono? Uma pesquisa por país, com o site ou o nome da oferta.
    const generico = /(vercel\.app|lovable\.app|netlify\.app|myshopify\.com)$/.test(a.dominio) || !/(whatsapp|wa\.me|google\.com|apple\.com|hotmart|kiwify|shopee|amazon|mercadolivre)/.test(a.dominio)
    const termo = d.valor.trim() || (a.dominio && generico ? `"${a.dominio}"` : a.titulo.split(/\s+/).slice(0, 4).join(" ") || a.anunciante), ps = (await ler<string[]>("paises_locais", PADRAO)).slice(0, 5)
    const rs = await Promise.all(ps.map(async (p) => { try { const r = await uma("meta", { q: termo, pais: p, estado: "ativos" }); return { pais: p, nome: nomePais(p), quantos: r.total ?? r.ids.length, erro: "" } } catch (e) { return { pais: p, nome: nomePais(p), quantos: null, erro: (e as Error).message } } }))
    return { termo, paises: rs }
  }
})
