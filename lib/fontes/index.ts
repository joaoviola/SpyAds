import "server-only"
import { juntar } from "../ads"
import { resumo } from "../cofre"
import { ler, q } from "../db"
import { Aviso } from "../aviso"
import { dominioDe } from "../classificar"
import { ALUGADAS, chaveOferta } from "../oferta"
import { PADRAO, TIKTOK, TIKTOK_OFICIAL, UE, paisesDe } from "../regioes"
import { metaMundial, tiktokMundial, type Pedido } from "./mundial"
import { metaOficial, tiktokOficial } from "./oficial"

export async function ligadas() {
  const s = new Map((await q("select nome, info from segredos")).map((x) => [x.nome as string, x.info as any]))
  return { mundial: s.has("mundial"), meta: s.has("meta"), metaAcaba: (s.get("meta")?.acaba as string) ?? null, tiktok: s.has("tiktok_key") && s.has("tiktok_secret"), ia: s.has("ia"), deploy: s.has("deploy") }
}
type Resposta = { ids: string[]; total: number | null; seguinte: string | null; avisos: string[] }
/** Uma pesquisa numa rede e num país. A mesma pesquisa não se paga duas vezes em seis horas. */
export async function uma(rede: "meta" | "tiktok", p: Pedido): Promise<{ ids: string[]; total: number | null; seguinte: string | null }> {
  const L = await ligadas(), chave = resumo(JSON.stringify([rede, p, L.mundial]))
  const c = (await q("select ids, total, seguinte from pesquisas where chave = $1 and em > now() - interval '6 hours'", [chave]))[0]; if (c) return c
  const fonte = rede === "meta" ? (L.mundial ? metaMundial : L.meta && (!p.pais || UE.includes(p.pais)) ? metaOficial : null) : L.tiktok ? tiktokOficial : L.mundial ? tiktokMundial : null
  if (!fonte) throw new Aviso(rede === "meta" ? (L.meta ? "A porta oficial da Meta só mostra anúncios comerciais da Europa. Para Angola, Brasil e outros países, ligue a fonte mundial em Ligações ou use a extensão." : "Ainda não há nenhuma fonte ligada. Abra Ligações, ou use a extensão no computador.") : "O TikTok ainda não está ligado. Abra Ligações.", 412)
  const r = await fonte(p), ids = await juntar(r.ads), termo = (p.q ?? "").replace(/"/g, "").trim().toLowerCase().slice(0, 60)
  // O TikTok não envia o texto do anúncio: guarda-se a palavra que o encontrou, para a pesquisa o voltar a mostrar.
  if (rede === "tiktok" && termo && ids.length) await q("update ads set achado = left(achado || ' | ' || $2::text, 2000) where id = any($1) and position($2::text in achado) = 0", [ids, termo])
  await q("insert into pesquisas (chave, ids, total, seguinte) values ($1, $2, $3, $4) on conflict (chave) do update set ids = excluded.ids, total = excluded.total, seguinte = excluded.seguinte, em = now()", [chave, ids, r.total, r.seguinte])
  return { ids, total: r.total, seguinte: r.seguinte }
}
export async function aoVivo(f: { q?: string; dominio?: string; rede?: string; regiao?: string; pais?: string; estado?: string; formato?: string; maxDias?: number; ordem?: string; link?: string }): Promise<Resposta> {
  if (f.rede === "marketplace") return { ids: [], total: null, seguinte: null, avisos: ["A Meta não diz que anúncios passaram no Marketplace, por isso nenhuma fonte os traz. Aqui aparecem os que a extensão vê quando você abre o Marketplace no computador."] }
  const locais = await ler<string[]>("paises_locais", PADRAO), paises = paisesDe(f.regiao ?? "", f.pais ?? "", locais).slice(0, 4)
  const casa = f.link ? dominioDe(f.link) : "", termo = f.link ? `"${ALUGADAS.test(casa) ? chaveOferta(f.link) || casa : casa}"` : f.dominio ? `"${f.dominio}"` : (f.q ?? "").trim(); if (!termo && f.rede !== "tiktok") throw new Aviso("Escreva o que procura, ou escolha um site.")
  const base: Pedido = { q: termo, estado: f.estado, formato: f.formato, ordem: f.ordem === "novos" ? "novos" : "forca", ...(f.maxDias != null ? { desde: new Date(Date.now() - f.maxDias * 86400_000).toISOString().slice(0, 10) } : {}) }
  const avisos: string[] = [], L = await ligadas(), tarefas: Promise<{ ids: string[]; total: number | null; seguinte: string | null }>[] = []
  if (f.rede !== "tiktok") {
    // Sem fonte mundial, só vale a pena perguntar à Meta pelos países da Europa.
    let ps = paises; if (!L.mundial && L.meta && ps.length) { const eu = ps.filter((x) => UE.includes(x)); if (eu.length < ps.length) avisos.push("Sem a fonte mundial, a Meta só mostra anúncios comerciais da Europa."); ps = eu }
    if (paises.length && !ps.length) { /* nada a perguntar */ } else for (const pais of ps.length ? ps : [""]) tarefas.push(uma("meta", { ...base, pais, ...(f.rede && f.rede !== "tiktok" ? { plataforma: f.rede } : {}) }))
  }
  if (f.rede === "tiktok" || (!f.rede && (L.tiktok || (f.link && L.mundial)))) {
    // O TikTok não deixa procurar pela ligação: procura-se pelo nome do site.
    if (f.link) base.q = casa.split(".")[0].replace(/-/g, " ")
    const ps = paises.filter((x) => (L.tiktok ? TIKTOK_OFICIAL : TIKTOK).includes(x))
    if (paises.length && !ps.length) { if (f.rede === "tiktok") avisos.push(f.pais ? "O TikTok não deixa pesquisar esse país. Aparecem só os da Europa que também correm lá." : "O TikTok não publica os anúncios desses países. Mudei a pesquisa para todos os que ele mostra."); if (f.rede === "tiktok" && (!f.pais || termo)) tarefas.push(uma("tiktok", { ...base, pais: "" })) } else for (const pais of ps.length ? ps.slice(0, 1) : [""]) tarefas.push(uma("tiktok", { ...base, pais }))
  }
  const rs = await Promise.allSettled(tarefas), bons = rs.filter((r) => r.status === "fulfilled").map((r: any) => r.value), maus = rs.filter((r) => r.status === "rejected").map((r: any) => r.reason)
  if (!bons.length && maus.length) throw maus[0]
  for (const m of maus) avisos.push(m instanceof Aviso ? m.message : "Uma das fontes falhou.")
  return { ids: [...new Set(bons.flatMap((b) => b.ids as string[]))], total: bons.reduce((s, b) => s + (b.total ?? 0), 0) || null, seguinte: null, avisos: [...new Set(avisos)] }
}
