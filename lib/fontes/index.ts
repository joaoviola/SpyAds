import "server-only"
import { semChaves } from "../sigilo"
import { aplicarMedidas, aplicarTopo, juntar, type Novo } from "../ads"
import { quem } from "../quem"
import { medida, novaMedida } from "./rede"
import { acaso, resumo } from "../cofre"
import { gravar, ler, q } from "../db"
import { Aviso, ESPERA_META } from "../aviso"
import { PLATAFORMAS, dominioDe, mencoes } from "../classificar"
import { marcaDoSite } from "../texto"
import { ALUGADAS, chaveOferta } from "../oferta"
import { CENTRO, PADRAO, TIKTOK_OFICIAL, UE, nomePais, paisesDe } from "../regioes"
import { metaMundial, tiktokMundial, topTikTok, type Pedido } from "./mundial"
import { metaOficial, tiktokOficial } from "./oficial"

export async function ligadas() {
  const s = new Map((await q("select nome, info from segredos")).map((x) => [x.nome as string, x.info as any]))
  return { mundial: s.has("mundial"), meta: s.has("meta"), metaEspera: s.has("meta") && Date.now() - Date.parse(s.get("meta")?.espera ?? "") < 3 * 3600_000, metaAcaba: (s.get("meta")?.acaba as string) ?? null, tiktok: s.has("tiktok_key") && s.has("tiktok_secret"), ia: s.has("ia"), deploy: s.has("deploy") }
}
type Estado = "COMPLETED" | "PARTIAL" | "FAILED"
interface Trazidos { ids: string[]; total: number | null; seguinte: string | null; estado: Estado; cache: boolean; aviso: string; novos: number; em: string; recolha: string }
const PALAVRAS_VENDA: Record<string, string[]> = { br: ["curso online", "acesso imediato", "ebook", "método", "aula grátis", "mentoria", "treinamento", "garantia de 7 dias"], gringa: ["online course", "supplement", "instant access", "ebook", "limited offer", "money back guarantee", "ai tool", "free trial"], drop: ["frete grátis", "free shipping", "50% off", "envío gratis", "spedizione gratuita", "livraison gratuite", "shop now", "order today"], quiz: ["faça o quiz", "take the quiz", "descubra o seu", "find out your", "teste grátis", "haz el test"] }
/** Nomes que também são palavras comuns nalguma língua ("temu" é "há tempo" em polaco): destas casas procura-se só o endereço. */
const COMUM = new Set(PLATAFORMAS.filter((x) => /^(temu|stripe|paddle|polar|interact|outgrow|creem|skool|whop|braip|ticto|dropi|awin|yampi|paypal|appmax|shopline|heyflow|kajabi|teachable)$/i.test(x.nome)).map((x) => x.id))
type Resposta = { ids: string[]; total: number | null; seguinte: string | null; avisos: string[]; estado: Estado; cache: boolean; novos: number; recolhas: string[] }
const hora = (d: unknown) => new Date(d as string).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Luanda" })
/** Uma pesquisa numa rede e num país. A mesma pesquisa não se paga duas vezes em seis horas; com `mais`, continua de onde ficou. Uma recolha parcial retoma-se sozinha e nunca passa por completa. */
export async function uma(rede: "meta" | "tiktok", p: Pedido, mais = false): Promise<Trazidos> {
  const { paginas, prazo, ...pede } = p, L = await ligadas(), fonte = rede === "meta" ? (L.mundial ? metaMundial : L.meta ? metaOficial : null) : L.mundial && p.pais && !TIKTOK_OFICIAL.includes(p.pais) && CENTRO.includes(p.pais) ? topTikTok : L.tiktok ? tiktokOficial : L.mundial ? tiktokMundial : null
  if (!fonte) throw new Aviso(rede === "meta" ? ("Ainda não há nenhuma fonte ligada. Abra Ligações, ou use a extensão no computador.") : "O TikTok ainda não está ligado. Abra Ligações.", 412)
  const porta = fonte === metaMundial ? "SearchApi, biblioteca da Meta" : fonte === metaOficial ? "API oficial da Meta" : fonte === topTikTok ? "SearchApi, Creative Center" : fonte === tiktokOficial ? "API oficial do TikTok" : "SearchApi, biblioteca do TikTok"
  // O país, a fonte e todos os filtros fazem parte da chave: uma pesquisa nunca responde por outra.
  const chave = resumo(JSON.stringify([rede, porta, pede])), c = (await q("select ids, total, seguinte, estado, aviso, em, em > now() - interval '6 hours' as fresca, em > now() - interval '2 minutes' as agora from pesquisas where chave = $1 and em > now() - interval '2 days'", [chave]))[0]
  const dela = (x: object = {}): Trazidos => ({ ids: c.ids, total: c.total, seguinte: c.seguinte, estado: c.estado, aviso: c.aviso, cache: true, novos: 0, em: c.em, recolha: "", ...x })
  if (c?.fresca && !(mais && c.seguinte) && (c.estado === "COMPLETED" || c.agora)) return dela()
  const retoma = c?.fresca && c.seguinte ? (c.seguinte as string) : undefined, id = acaso(9), m = novaMedida(), dono = quem.getStore()?.id ?? ""
  await q("insert into recolhas (id, plataforma, fonte, pais, parametros, estado, conta) values ($1, $2, $3, $4, $5, 'RUNNING', $6)", [id, rede, porta, p.pais ?? "", JSON.stringify({ ...pede, ...(retoma ? { continua: true } : {}) }), dono])
  const fecha = (estado: Estado, x: { recebidos?: number; processados?: number; duplicados?: number; rejeitados?: number; guardados?: number; novos?: number } = {}, erro = "") => q("update recolhas set estado = $2, fim = now(), http = $3, pedidas = $4, paginas = $5, tentativas = $6, erros = $7, recebidos = $8, processados = $9, duplicados = $10, rejeitados = $11, guardados = $12, novos = $13 where id = $1", [id, estado, m.http, m.pedidas, m.recebidas, m.tentativas, [...m.erros, ...(erro ? [erro] : [])].map((e) => semChaves(e).slice(0, 200)).slice(0, 12), x.recebidos ?? 0, x.processados ?? 0, x.duplicados ?? 0, x.rejeitados ?? 0, x.guardados ?? 0, x.novos ?? 0])
  try {
    const r = await medida.run(m, async () => { const vai = { ...pede, paginas, prazo }; if (!retoma) return fonte(vai); try { return await fonte({ ...vai, seguinte: retoma }) } catch (e) { if (e instanceof Aviso && e.status === 429) throw e; /* o ponto onde ia já não serve: começa de novo */ return fonte(vai) } }) as { ads: Novo[]; total: number | null; seguinte: string | null; parcial?: string; aviso?: string; recebidos?: number }
    const unicos = [...new Set(r.ads.map((a) => `${a.rede}:${a.id}`))], havia = new Set((await q("select id from ads where id = any($1)", [unicos])).map((x) => x.id as string)), ids = await juntar(r.ads); await aplicarTopo(r.ads); await aplicarMedidas(r.ads)
    const novos = ids.filter((x) => !havia.has(x)).length, estado: Estado = r.parcial ? "PARTIAL" : "COMPLETED", termo = (p.q ?? "").replace(/"/g, "").trim().toLowerCase().slice(0, 60), todos = [...new Set([...((c?.fresca && c.ids) || []), ...ids])] as string[]
    // Guarda-se o que os encontrou: o TikTok não envia o texto, e a Meta procura também em textos que não mostra. Entre aspas quer dizer frase exata.
    const marca = /^".*"$/.test((p.q ?? "").trim()) ? `"${termo}"` : termo; if (termo && ids.length) await q("with x as (select id from ads where id = any($1) and position($2::text in achado) = 0 order by id for update) update ads set achado = left(ads.achado || ' | ' || $2::text, 2000) from x where ads.id = x.id", [ids, marca])
    // A Meta confirmou que estes anúncios trazem este endereço: contam para a casa de venda ou para o site.
    if (rede === "meta" && ids.length && /^".+\.[a-z]{2,}"$/.test(marca)) { const x = mencoes(termo); if (x.casas.length || x.sitios.length) await q("update ads set cobra = (select coalesce(array_agg(distinct z), '{}') from unnest(cobra || $2::text[]) z), sites = (select coalesce(array_agg(distinct z), '{}') from unnest(sites || $3::text[]) z) where id = any($1)", [ids, x.casas, x.sitios]) }
    await q("insert into pesquisas (chave, ids, total, seguinte, estado, aviso) values ($1, $2, $3, $4, $5, $6) on conflict (chave) do update set ids = excluded.ids, total = coalesce(excluded.total, pesquisas.total), seguinte = excluded.seguinte, estado = excluded.estado, aviso = excluded.aviso, em = now()", [chave, todos, r.total, r.seguinte, estado, r.parcial || r.aviso || ""])
    await fecha(estado, { recebidos: r.recebidos ?? r.ads.length, processados: r.ads.length, duplicados: r.ads.length - unicos.length, rejeitados: unicos.length - ids.length, guardados: ids.length, novos }, r.parcial)
    return { ids: todos, total: r.total ?? c?.total ?? null, seguinte: r.seguinte, estado, cache: false, aviso: r.parcial || r.aviso || "", novos, em: new Date().toISOString(), recolha: id }
  } catch (e) {
    await fecha("FAILED", {}, e instanceof Aviso ? e.tecnico || e.message : `falha interna ${(e as { code?: string })?.code ?? ""}`.trim()).catch(() => {})
    // A fonte caiu, mas o que já se tinha continua a servir, dito como tal.
    if (c?.ids.length) return dela({ estado: "PARTIAL", aviso: `A fonte falhou agora. Mostro o que chegou às ${hora(c.em)}.`, recolha: id })
    throw e
  }
}
/** Na Meta, primeiro a frase exata. Se vierem poucos, junta-se a pesquisa por palavras soltas. */
async function naMeta(p: Pedido, mais: boolean): Promise<Trazidos> {
  const t = (p.q ?? "").trim(); if (!t || /^".*"$/.test(t)) return uma("meta", { ...p, paginas: 2, prazo: 14_000 }, mais)
  const a = await uma("meta", { ...p, q: `"${t}"`, paginas: 2, prazo: 14_000 }, mais); if (a.ids.length >= 25 || !/\s/.test(t)) return a
  const b = await uma("meta", p, mais).catch(() => null); return b ? { ...a, ids: [...new Set([...a.ids, ...b.ids])], novos: a.novos + b.novos, seguinte: a.seguinte ?? b.seguinte } : a
}
/** Um país sem palavra: uma de cada vez, na língua de lá. */
const DO_PAIS: Record<string, string[]> = { pt: ["entrega", "curso", "whatsapp", "promoção", "encomende já", "loja online", "inscreva-se", "desconto"], es: ["envío gratis", "curso", "oferta", "compra ahora", "descuento"], en: ["shop now", "free shipping", "course", "limited offer", "order now"] }
export async function aoVivo(f: { q?: string; dominio?: string; rede?: string; regiao?: string; pais?: string; estado?: string; formato?: string; maxDias?: number; ordem?: string; link?: string; mais?: boolean; plataforma?: string }): Promise<Resposta> {
  f = { ...f, rede: f.rede === "tudo" ? "" : f.rede }; const soMeta = !!f.rede && f.rede !== "tiktok", umaRede = soMeta && f.rede !== "meta"
  if (f.rede === "marketplace") return { ids: [], total: null, seguinte: null, estado: "COMPLETED", cache: false, novos: 0, recolhas: [], avisos: ["A Meta não diz que anúncios passaram no Marketplace, por isso nenhuma fonte os traz. Aqui aparecem os que a extensão vê quando você abre o Marketplace no computador."] }
  const L0 = await ligadas(), locais = await ler<string[]>("paises_locais", PADRAO), todosPaises = paisesDe(f.regiao ?? "", f.pais ?? "", locais), paises = todosPaises.slice(0, 4)
  const casa = f.link ? dominioDe(f.link) : "", termo = f.plataforma && !f.link && !f.dominio && !f.q ? `"${PLATAFORMAS.find((x) => x.id === f.plataforma)?.dominios[0] ?? ""}"` : f.link ? `"${ALUGADAS.test(casa) ? chaveOferta(f.link) || casa : casa}"` : f.dominio ? `"${f.dominio}"` : (f.q ?? "").trim(); const casaVenda = PLATAFORMAS.find((x) => x.id === f.plataforma)
  if (!termo && !f.pais && f.rede !== "tiktok" && !L0.tiktok) throw new Aviso("Escreva o que procura, ou escolha um site.")
  const base: Pedido = { q: termo, estado: f.estado, formato: f.formato, ordem: f.ordem === "novos" ? "novos" : "forca", ...(f.maxDias != null ? { desde: new Date(Date.now() - f.maxDias * 86400_000).toISOString().slice(0, 10) } : {}) }
  const avisos: string[] = [], L = await ligadas(), tarefas: Promise<Trazidos>[] = [], mais = !!f.mais
  if (todosPaises.length > paises.length) avisos.push(`Nesta região perguntei por ${paises.map(nomePais).join(", ")}. Escolha um país para ir a fundo.`)
  // Enquanto a Meta não aceitar a conta, não se perde tempo a perguntar: volta a tentar-se de três em três horas.
  const parada = L.metaEspera && !L.mundial; if (soMeta && parada) throw new Aviso("O Facebook e o Instagram ainda esperam a confirmação da identidade do dono na Meta. Enquanto isso, mostro o que já está na biblioteca.", ESPERA_META)
  if (f.rede !== "tiktok" && !parada) {
    // Pergunta-se à Meta por todos os países; fora da Europa ela entrega menos, e diz-se.
    const ps = paises, longe = ps.filter((x) => !UE.includes(x)); if (!L.mundial && L.meta && longe.length) avisos.push(`A API grátis da Meta não entrega os anúncios comerciais que só passaram em ${longe.map(nomePais).join(", ")}. Para os ver todos, abra a Biblioteca oficial.`)
    if (paises.length && !ps.length) { /* nada a perguntar */ } else for (const pais of ps.length ? ps : [""]) {
      const so = umaRede ? { plataforma: f.rede } : {}; let q1 = termo
      if (!q1 && pais) { const l = DO_PAIS[["AO", "BR", "MZ", "PT", "CV", "GW", "ST", "TL"].includes(pais) ? "pt" : ["ES", "MX", "AR", "CL", "CO", "PE", "UY", "PY", "BO", "EC", "VE", "CR", "PA", "DO", "GT"].includes(pais) ? "es" : "en"], k = `roda_${pais}`, n = await ler<number>(k, 0); await gravar(k, n + 1); q1 = l[n % l.length] }
      if (!q1) continue
      // Uma casa de pagamento tem vários endereços: procuram-se todos, e ainda ofertas do género que lá se vende, para seguir o funil.
      if (casaVenda && !f.q && !f.dominio && !f.link) { const g = casaVenda.grupo, t = PALAVRAS_VENDA[g], n = await ler<number>("roda_casa", 0); await gravar("roda_casa", n + 1); for (const d of casaVenda.dominios.filter((x) => !/^(cdn|js)\.|cdn/.test(x)).slice(0, 3)) tarefas.push(uma("meta", { ...base, ...so, q: `"${d}"`, pais, paginas: 2, prazo: 14_000 }, mais)); if (!COMUM.has(casaVenda.id)) tarefas.push(uma("meta", { ...base, ...so, q: `"${casaVenda.nome}"`, pais }, mais)); tarefas.push(uma("meta", { ...base, ...so, q: t[n % t.length], pais: pais || (g === "br" ? "BR" : "US") }, mais)) }
      else {
        tarefas.push(naMeta({ ...base, ...so, q: q1, pais }, mais))
        // Um site procura-se também pelo nome da marca; depois fica quem leva mesmo a esse site.
        const alvo = f.dominio || (casa && !ALUGADAS.test(casa) ? casa : /^(www\.)?[a-z0-9-]+(\.[a-z]{2,}){1,2}$/i.test(termo) ? termo : ""), marca = alvo && !mencoes(alvo).sitios.length ? marcaDoSite(alvo) : ""
        if (marca) tarefas.push(uma("meta", { ...base, ...so, q: `"${marca}"`, pais, paginas: 2, prazo: 14_000 }, mais))
      }
    }
  }
  if (f.rede === "tiktok" || (!f.rede && (L.tiktok || (f.link && L.mundial)))) {
    // O TikTok não deixa procurar pela ligação: procura-se pelo nome do site.
    if (f.link) base.q = casa.split(".")[0].replace(/-/g, " ")
    // O TikTok também não deixa procurar por site nem por casa de pagamento. Trazem-se ofertas do género que lá se vende, e depois seguem-se as ligações para ver quais lá chegam.
    if (f.dominio || casaVenda) { const t = PALAVRAS_VENDA[casaVenda?.grupo ?? (/shopify|nuvem|shop|loja/.test(f.dominio ?? "") ? "drop" : "br")], n = await ler<number>("roda_venda", 0); await gravar("roda_venda", n + 1); base.q = (f.q ?? "").trim() || t[n % t.length] }
    // Pergunta-se por todos os países pedidos, sem decidir por eles. A fonte mundial tem o Creative Center para os de fora da Europa.
    for (const pais of paises.slice(0, 4)) tarefas.push(L.mundial && CENTRO.includes(pais) && !TIKTOK_OFICIAL.includes(pais) ? uma("tiktok", { pais, ordem: base.ordem, ...(base.desde ? { desde: base.desde } : {}) }, mais) : uma("tiktok", { ...base, pais }, mais))
    if (!paises.length) tarefas.push(uma("tiktok", { ...base, pais: "" }, mais))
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
