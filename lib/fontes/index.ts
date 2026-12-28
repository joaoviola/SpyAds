import "server-only"
import { aplicarMedidas, aplicarTopo, juntar, type Novo } from "../ads"
import { quem } from "../quem"
import { medida, novaMedida } from "./rede"
import { acaso, resumo } from "../cofre"
import { gravar, ler, q } from "../db"
import { Aviso, ESPERA_META } from "../aviso"
import { PLATAFORMAS, dominioDe } from "../classificar"
import { ALUGADAS, chaveOferta } from "../oferta"
import { CENTRO, PADRAO, TIKTOK, TIKTOK_OFICIAL, UE, nomePais, paisesDe } from "../regioes"
import { metaMundial, tiktokMundial, topTikTok, type Pedido } from "./mundial"
import { metaOficial, tiktokOficial } from "./oficial"

export async function ligadas() {
  const s = new Map((await q("select nome, info from segredos")).map((x) => [x.nome as string, x.info as any]))
  return { mundial: s.has("mundial"), meta: s.has("meta"), metaEspera: s.has("meta") && Date.now() - Date.parse(s.get("meta")?.espera ?? "") < 3 * 3600_000, metaAcaba: (s.get("meta")?.acaba as string) ?? null, tiktok: s.has("tiktok_key") && s.has("tiktok_secret"), ia: s.has("ia"), deploy: s.has("deploy") }
}
export type Estado = "COMPLETED" | "PARTIAL" | "FAILED"
interface Trazidos { ids: string[]; total: number | null; seguinte: string | null; estado: Estado; cache: boolean; aviso: string; novos: number; em: string; recolha: string }
const PALAVRAS_VENDA: Record<string, string[]> = { br: ["curso online", "acesso imediato", "ebook", "método", "aula grátis", "mentoria", "treinamento", "garantia de 7 dias"], gringa: ["online course", "supplement", "instant access", "ebook", "limited offer", "money back guarantee", "ai tool", "free trial"], drop: ["frete grátis", "free shipping", "50% off", "envío gratis", "spedizione gratuita", "livraison gratuite", "shop now", "order today"], quiz: ["faça o quiz", "take the quiz", "descubra o seu", "find out your", "teste grátis", "haz el test"] }
type Resposta = { ids: string[]; total: number | null; seguinte: string | null; avisos: string[]; estado: Estado; cache: boolean; novos: number; recolhas: string[] }
const hora = (d: unknown) => new Date(d as string).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Luanda" })
/** Uma pesquisa numa rede e num país. A mesma pesquisa não se paga duas vezes em seis horas; com `mais`, continua de onde ficou. Uma recolha parcial retoma-se sozinha e nunca passa por completa. */
export async function uma(rede: "meta" | "tiktok", p: Pedido, mais = false): Promise<Trazidos> {
  const { paginas, prazo, ...pede } = p, L = await ligadas(), fonte = rede === "meta" ? (L.mundial ? metaMundial : L.meta && (!p.pais || UE.includes(p.pais)) ? metaOficial : null) : L.mundial && p.pais && !TIKTOK_OFICIAL.includes(p.pais) && CENTRO.includes(p.pais) ? topTikTok : L.tiktok ? tiktokOficial : L.mundial ? tiktokMundial : null
  if (!fonte) throw new Aviso(rede === "meta" ? (L.meta ? "A porta oficial da Meta só mostra anúncios comerciais da Europa. Para Angola, Brasil, Estados Unidos e outros países, ligue a fonte mundial em Ligações ou use a extensão." : "Ainda não há nenhuma fonte ligada. Abra Ligações, ou use a extensão no computador.") : "O TikTok ainda não está ligado. Abra Ligações.", 412)
  const porta = fonte === metaMundial ? "SearchApi, biblioteca da Meta" : fonte === metaOficial ? "API oficial da Meta" : fonte === topTikTok ? "SearchApi, Creative Center" : fonte === tiktokOficial ? "API oficial do TikTok" : "SearchApi, biblioteca do TikTok"
  // O país, a fonte e todos os filtros fazem parte da chave: uma pesquisa nunca responde por outra.
  const chave = resumo(JSON.stringify([rede, porta, pede])), c = (await q("select ids, total, seguinte, estado, aviso, em, em > now() - interval '6 hours' as fresca, em > now() - interval '2 minutes' as agora from pesquisas where chave = $1 and em > now() - interval '2 days'", [chave]))[0]
  const dela = (x: object = {}): Trazidos => ({ ids: c.ids, total: c.total, seguinte: c.seguinte, estado: c.estado, aviso: c.aviso, cache: true, novos: 0, em: c.em, recolha: "", ...x })
  if (c?.fresca && !(mais && c.seguinte) && (c.estado === "COMPLETED" || c.agora)) return dela()
  const retoma = c?.fresca && c.seguinte ? (c.seguinte as string) : undefined, id = acaso(9), m = novaMedida(), dono = quem.getStore()?.id ?? ""
  await q("insert into recolhas (id, plataforma, fonte, pais, parametros, estado, conta) values ($1, $2, $3, $4, $5, 'RUNNING', $6)", [id, rede, porta, p.pais ?? "", JSON.stringify({ ...pede, ...(retoma ? { continua: true } : {}) }), dono])
  const fecha = (estado: Estado, x: { recebidos?: number; processados?: number; duplicados?: number; rejeitados?: number; guardados?: number; novos?: number } = {}, erro = "") => q("update recolhas set estado = $2, fim = now(), http = $3, pedidas = $4, paginas = $5, tentativas = $6, erros = $7, recebidos = $8, processados = $9, duplicados = $10, rejeitados = $11, guardados = $12, novos = $13 where id = $1", [id, estado, m.http, m.pedidas, m.recebidas, m.tentativas, [...m.erros, ...(erro ? [erro] : [])].map((e) => e.slice(0, 200)).slice(0, 12), x.recebidos ?? 0, x.processados ?? 0, x.duplicados ?? 0, x.rejeitados ?? 0, x.guardados ?? 0, x.novos ?? 0])
  try {
    const r = await medida.run(m, async () => { const vai = { ...pede, paginas, prazo }; if (!retoma) return fonte(vai); try { return await fonte({ ...vai, seguinte: retoma }) } catch (e) { if (e instanceof Aviso && e.status === 429) throw e; /* o ponto onde ia já não serve: começa de novo */ return fonte(vai) } }) as { ads: Novo[]; total: number | null; seguinte: string | null; parcial?: string; recebidos?: number }
    const unicos = [...new Set(r.ads.map((a) => `${a.rede}:${a.id}`))], havia = new Set((await q("select id from ads where id = any($1)", [unicos])).map((x) => x.id as string)), ids = await juntar(r.ads); await aplicarTopo(r.ads); await aplicarMedidas(r.ads)
    const novos = ids.filter((x) => !havia.has(x)).length, estado: Estado = r.parcial ? "PARTIAL" : "COMPLETED", termo = (p.q ?? "").replace(/"/g, "").trim().toLowerCase().slice(0, 60), todos = [...new Set([...((c?.fresca && c.ids) || []), ...ids])] as string[]
    // O TikTok não envia o texto do anúncio: guarda-se a palavra que o encontrou, para a pesquisa o voltar a mostrar.
    if (rede === "tiktok" && termo && ids.length) await q("with x as (select id from ads where id = any($1) and position($2::text in achado) = 0 order by id for update) update ads set achado = left(ads.achado || ' | ' || $2::text, 2000) from x where ads.id = x.id", [ids, termo])
    await q("insert into pesquisas (chave, ids, total, seguinte, estado, aviso) values ($1, $2, $3, $4, $5, $6) on conflict (chave) do update set ids = excluded.ids, total = coalesce(excluded.total, pesquisas.total), seguinte = excluded.seguinte, estado = excluded.estado, aviso = excluded.aviso, em = now()", [chave, todos, r.total, r.seguinte, estado, r.parcial ?? ""])
    await fecha(estado, { recebidos: r.recebidos ?? r.ads.length, processados: r.ads.length, duplicados: r.ads.length - unicos.length, rejeitados: unicos.length - ids.length, guardados: ids.length, novos }, r.parcial)
    return { ids: todos, total: r.total ?? c?.total ?? null, seguinte: r.seguinte, estado, cache: false, aviso: r.parcial ?? "", novos, em: new Date().toISOString(), recolha: id }
  } catch (e) {
    await fecha("FAILED", {}, e instanceof Aviso ? e.tecnico || e.message : `falha interna ${(e as { code?: string })?.code ?? ""}`.trim()).catch(() => {})
    // A fonte caiu, mas o que já se tinha continua a servir, dito como tal.
    if (c?.ids.length) return dela({ estado: "PARTIAL", aviso: `A fonte falhou agora. Mostro o que chegou às ${hora(c.em)}.`, recolha: id })
    throw e
  }
}
export async function aoVivo(f: { q?: string; dominio?: string; rede?: string; regiao?: string; pais?: string; estado?: string; formato?: string; maxDias?: number; ordem?: string; link?: string; mais?: boolean; plataforma?: string }): Promise<Resposta> {
  if (f.rede === "marketplace") return { ids: [], total: null, seguinte: null, estado: "COMPLETED", cache: false, novos: 0, recolhas: [], avisos: ["A Meta não diz que anúncios passaram no Marketplace, por isso nenhuma fonte os traz. Aqui aparecem os que a extensão vê quando você abre o Marketplace no computador."] }
  const L0 = await ligadas(), locais = await ler<string[]>("paises_locais", PADRAO), todosPaises = paisesDe(f.regiao ?? "", f.pais ?? "", locais), paises = todosPaises.slice(0, 4)
  const casa = f.link ? dominioDe(f.link) : "", termo = f.plataforma && !f.link && !f.dominio && !f.q ? `"${PLATAFORMAS.find((x) => x.id === f.plataforma)?.dominios[0] ?? ""}"` : f.link ? `"${ALUGADAS.test(casa) ? chaveOferta(f.link) || casa : casa}"` : f.dominio ? `"${f.dominio}"` : (f.q ?? "").trim(); const casaVenda = PLATAFORMAS.find((x) => x.id === f.plataforma)
  if (!termo && f.rede !== "tiktok" && !L0.tiktok) throw new Aviso("Escreva o que procura, ou escolha um site.")
  const base: Pedido = { q: termo, estado: f.estado, formato: f.formato, ordem: f.ordem === "novos" ? "novos" : "forca", ...(f.maxDias != null ? { desde: new Date(Date.now() - f.maxDias * 86400_000).toISOString().slice(0, 10) } : {}) }
  const avisos: string[] = [], L = await ligadas(), tarefas: Promise<Trazidos>[] = [], mais = !!f.mais
  if (todosPaises.length > paises.length) avisos.push(`Nesta região perguntei por ${paises.map(nomePais).join(", ")}. Escolha um país para ir a fundo.`)
  // Enquanto a Meta não aceitar a conta, não se perde tempo a perguntar: volta a tentar-se de três em três horas.
  const parada = L.metaEspera && !L.mundial; if (f.rede && f.rede !== "tiktok" && parada) throw new Aviso("O Facebook e o Instagram ainda esperam a confirmação da identidade do dono na Meta. Enquanto isso, mostro o que já está na biblioteca.", ESPERA_META)
  if (f.rede !== "tiktok" && !parada) {
    // Sem fonte mundial, só vale a pena perguntar à Meta pelos países da Europa.
    let ps = paises; if (!L.mundial && L.meta && ps.length) { const eu = ps.filter((x) => UE.includes(x)); if (eu.length < ps.length) avisos.push("Sem a fonte mundial, a Meta só mostra anúncios comerciais da Europa."); ps = eu }
    if (paises.length && !ps.length) { /* nada a perguntar */ } else for (const pais of ps.length ? ps : [""]) tarefas.push(uma("meta", { ...base, pais, ...(f.rede && f.rede !== "tiktok" ? { plataforma: f.rede } : {}) }, mais))
  }
  if (f.rede === "tiktok" || (!f.rede && (L.tiktok || (f.link && L.mundial)))) {
    // O TikTok não deixa procurar pela ligação: procura-se pelo nome do site.
    if (f.link) base.q = casa.split(".")[0].replace(/-/g, " ")
    // O TikTok também não deixa procurar por site nem por casa de pagamento. Trazem-se ofertas do género que lá se vende, e depois seguem-se as ligações para ver quais lá chegam.
    if (f.dominio || casaVenda) { const t = PALAVRAS_VENDA[casaVenda?.grupo ?? (/shopify|nuvem|shop|loja/.test(f.dominio ?? "") ? "drop" : "br")], n = await ler<number>("roda_venda", 0); await gravar("roda_venda", n + 1); base.q = (f.q ?? "").trim() || t[n % t.length] }
    const da = L.tiktok ? TIKTOK_OFICIAL : TIKTOK, dentro = paises.filter((x) => da.includes(x)).slice(0, 3), fora = paises.filter((x) => !da.includes(x)), centro = fora.filter((x) => CENTRO.includes(x)).slice(0, 3)
    for (const pais of dentro) tarefas.push(uma("tiktok", { ...base, pais }, mais))
    if (!paises.length) tarefas.push(uma("tiktok", { ...base, pais: "" }, mais))
    if (f.rede === "tiktok" && fora.length) {
      if (L.mundial) for (const pais of centro) tarefas.push(uma("tiktok", { pais, ordem: base.ordem, ...(base.desde ? { desde: base.desde } : {}) }, mais))
      else avisos.push(`O acesso oficial do TikTok só pesquisa a Europa. Para ${fora.slice(0, 3).map(nomePais).join(", ")}, ligue a fonte mundial ou use a extensão.`)
      // Mesmo sem poder pedir o país, uma palavra de lá costuma trazer alguns.
      if (termo && L.tiktok) tarefas.push(uma("tiktok", { ...base, pais: "" }, mais))
    }
  }
  const rs = await Promise.allSettled(tarefas), bons = rs.filter((r) => r.status === "fulfilled").map((r: any) => r.value), maus = rs.filter((r) => r.status === "rejected").map((r: any) => r.reason)
  if (!bons.length && maus.length) throw maus[0]
  if (!bons.length && !maus.length && !avisos.length) avisos.push("Nenhuma fonte ligada cobre este pedido.")
  for (const m of maus) if (m?.status !== ESPERA_META) avisos.push(m instanceof Aviso ? m.message : "Uma das fontes falhou.")
  for (const b of bons) if (b.aviso) avisos.push(b.aviso)
  const recolhas = bons.map((b) => b.recolha).filter(Boolean) as string[], ids = [...new Set(bons.flatMap((b) => b.ids as string[]))]
  if (recolhas.length) await q("update recolhas r set mostrados = (select count(*)::int from ads a where a.id = any($2) and a.rede = r.plataforma and (r.pais = '' or r.pais = any(a.paises))) where r.id = any($1)", [recolhas, ids])
  return { ids, total: bons.reduce((s, b) => s + (b.total ?? 0), 0) || null, seguinte: bons.find((b) => b.seguinte)?.seguinte ?? null, avisos: [...new Set(avisos)], estado: maus.some((m) => m?.status !== ESPERA_META) || bons.some((b) => b.estado !== "COMPLETED") ? "PARTIAL" : "COMPLETED", cache: bons.length > 0 && bons.every((b) => b.cache), novos: bons.reduce((s, b) => s + b.novos, 0), recolhas }
}
