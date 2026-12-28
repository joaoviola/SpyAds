import "server-only"
import { createHmac } from "node:crypto"
import { guardarSegredo, segredo } from "../cofre"
import { gravar, ler, q } from "../db"
import { Aviso, ESPERA_META } from "../aviso"
import { insistir } from "./rede"
import { UE, nomePais } from "../regioes"
import { datasTikTok, explicar, perguntarTikTok } from "./tiktok"
import type { Novo } from "../ads"
import type { Pedido } from "./mundial"

const G = "https://graph.facebook.com/v26.0"
const EXTRA = ",impressions,spend,currency,age_country_gender_reach_breakdown,target_gender,target_ages,target_locations,beneficiary_payers"
const CAMPOS = "id,page_id,page_name,ad_creative_bodies,ad_creative_link_titles,ad_creative_link_captions,ad_creative_link_descriptions,ad_delivery_start_time,ad_delivery_stop_time,publisher_platforms,eu_total_reach" + EXTRA
/** Onde e por quem foi visto, somando as idades de cada país. Só vem para a Europa e o Reino Unido. */
function quem(a: any): { em: string; paises: [string, number][]; idades: [string, number, number][]; publico: string } {
  const ps = new Map<string, number>(), id = new Map<string, [number, number]>()
  for (const c of a.age_country_gender_reach_breakdown ?? []) for (const g of c.age_gender_breakdowns ?? []) { const m = Number(g.male) || 0, f = Number(g.female) || 0; ps.set(String(c.country), (ps.get(String(c.country)) ?? 0) + m + f + (Number(g.unknown) || 0)); const x = id.get(g.age_range) ?? [0, 0]; id.set(g.age_range, [x[0] + f, x[1] + m]) }
  return { em: new Date().toISOString().slice(0, 10), paises: [...ps].filter((x) => /^[A-Z]{2}$/.test(x[0])).sort((x, y) => y[1] - x[1]).slice(0, 40), idades: [...id].filter((x) => /^\d/.test(x[0])).sort((x, y) => x[0].localeCompare(y[0])).map(([k, [f, m]]) => [k, f, m]), publico: /^women/i.test(a.target_gender ?? "") ? "mulheres" : /^men/i.test(a.target_gender ?? "") ? "homens" : a.target_gender ? "homens e mulheres" : "" }
}
/** O que o anunciante escolheu, quando a Meta o publica: idades, locais e quem paga. */
function escolhas(a: any) {
  const id = (a.target_ages ?? []).map(String).filter((x: string) => /^\d{1,2}\+?$/.test(x)), lo = (a.target_locations ?? []).filter((x: any) => x?.name && !x.excluded).map((x: any) => String(x.name).slice(0, 60)).slice(0, 12), pg = String(a.beneficiary_payers?.[0]?.payer ?? a.beneficiary_payers?.[0]?.beneficiary ?? "").slice(0, 120)
  return { ...(id.length ? { faixas: id.length > 1 ? `${id[0]} a ${id.at(-1)}` : id[0] } : {}), ...(lo.length ? { locais: lo } : {}), ...(pg ? { pagador: pg } : {}) }
}
const entre = (x: any) => { const n = (y: any) => Number(y).toLocaleString("pt-PT"); return x.upper_bound ? `${n(x.lower_bound)} a ${n(x.upper_bound)}` : `${n(x.lower_bound)} ou mais` }
const prova = async (t: string) => { const s = await segredo("meta_secret"); return s ? { appsecret_proof: createHmac("sha256", s).update(t).digest("hex") } : ({} as Record<string, string>) }
/** Os mercados fora da Europa que mais interessam. */
const LONGE = ["AO", "BR", "MZ", "CV", "US", "CA", "MX", "AR", "CO", "CL", "PE", "ZA", "NG", "AE", "AU", "IN"]
const irMeta = insistir("meta", { tempo: 25_000 }), irTikTok = insistir("tiktok"), irFicha = insistir("tiktok-ficha", { tempo: 10_000, prazo: 14_000, tentativas: 2 })
export { irFicha }
async function graph(caminho: string, p: Record<string, string>, token?: string): Promise<any> {
  const r = await irMeta(`${G}/${caminho}?${new URLSearchParams(p)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(30_000), cache: "no-store" }).catch(() => null), j: any = await r?.json().catch(() => null)
  if (!r || !j) throw new Aviso("O Facebook e o Instagram não responderam agora.", 504)
  // Se a Meta não aceitar os campos de impressões e gasto, pede-se o mesmo sem eles.
  if ([1, 100].includes(j.error?.code) && p.fields?.includes(EXTRA) && !/reduce the amount/i.test(j.error?.message ?? "")) return graph(caminho, { ...p, fields: p.fields.replace(EXTRA, "") }, token)
  // Quando a Meta diz que é muita coisa de uma vez, pede-se menos por página.
  if (/reduce the amount/i.test(j.error?.message ?? "") && Number(p.limit) > 25) return graph(caminho, { ...p, limit: String(Math.max(25, Math.floor(Number(p.limit) / 3))) }, token)
  if (j.error) { const c = j.error.code; if (c === 10 || j.error.error_subcode === 2332002) { await q("update segredos set info = info || jsonb_build_object('espera', now()) where nome = 'meta'"); throw new Aviso("O Facebook e o Instagram ainda esperam que o dono confirme a identidade em facebook.com/ID e aceite as condições da Biblioteca de Anúncios.", ESPERA_META, `Meta ${c}`) } throw new Aviso(c === 190 ? "O acesso da Meta expirou ou está errado. Crie outro em Ligações." : c === 613 || c === 4 ? "A Meta pediu uma pausa: muitas pesquisas seguidas. Espere uns minutos." : "A Meta não aceitou o pedido agora.", 502, `Meta ${c}: ${String(j.error.message ?? "").slice(0, 120)}`) }
  return j
}
/** Troca o acesso de uma hora por um de cerca de 60 dias e guarda a data em que acaba. */
export async function ligarMeta(app: string, chave: string, token: string) {
  let t = token, acaba: string | null = null
  if (app && chave) { const j = await graph("oauth/access_token", { grant_type: "fb_exchange_token", client_id: app, client_secret: chave, fb_exchange_token: token }); t = j.access_token; acaba = new Date(Date.now() + (j.expires_in ?? 60 * 86400) * 1000).toISOString(); await guardarSegredo("meta_secret", chave) } else await q("delete from segredos where nome = 'meta_secret'")
  await guardarSegredo("meta", t, { acaba })
}
export async function metaOficial(p: Pedido) {
  const t = await segredo("meta"); if (!t) throw new Aviso("Falta ligar a conta da Meta. Está em Ligações.", 412)
  const paises = p.pais ? [p.pais] : ["ALL"];
  const s: Record<string, string> = { ad_reached_countries: JSON.stringify(paises), ad_active_status: p.estado === "parados" ? "INACTIVE" : p.estado === "todos" ? "ALL" : "ACTIVE", ad_type: "ALL", fields: CAMPOS, limit: "250", ...(await prova(t)) }
  if (p.q) { const exata = /^".*"$/.test(p.q); s.search_terms = p.q.replace(/"/g, "").slice(0, 100); if (exata) s.search_type = "KEYWORD_EXACT_PHRASE" }
  if (p.pagina_id) s.search_page_ids = JSON.stringify([p.pagina_id]); if (p.plataforma) s.publisher_platforms = JSON.stringify([p.plataforma.toUpperCase()]); if (p.formato === "video" || p.formato === "imagem") s.media_type = p.formato === "video" ? "VIDEO" : "IMAGE"; if (p.desde) s.ad_delivery_date_min = p.desde; if (p.seguinte) s.after = p.seguinte
  let j: any; try { j = await graph("ads_archive", s, t) } catch (e) { if (p.pais || !(e instanceof Aviso) || !/^Meta (1|100):/.test(e.tecnico)) throw e; s.ad_reached_countries = JSON.stringify(UE); j = await graph("ads_archive", s, t) }
  // "ALL" responde muitas vezes com uma lista vazia, sem erro nenhum. Nesse caso perguntam-se os países pelo nome: primeiro o mundo, e se a Meta não aceitar a lista, a Europa.
  if (!p.pais && !p.seguinte && Array.isArray(j.data) && !j.data.length) for (const l of [[...UE, ...LONGE], UE]) { const m = await graph("ads_archive", { ...s, ad_reached_countries: JSON.stringify(l) }, t).catch(() => null); if (m?.data?.length) { s.ad_reached_countries = JSON.stringify(l); j = m; break } }
  if (!Array.isArray(j.data)) throw new Aviso("A Meta respondeu de uma forma que não percebi. Nada foi apagado.", 502); const hoje = new Date().toISOString().slice(0, 10)
  // Páginas seguintes, enquanto houver tempo. Se uma falhar, fica o que chegou, marcado como parcial, com o sítio onde continuar.
  const comeco = Date.now(), todos: any[] = [...j.data]; let segue: string | null = j.paging?.next ? j.paging.cursors?.after ?? null : null, parcial = ""
  for (let n = 1; segue && n < (p.paginas ?? 1); n++) { if (Date.now() - comeco > (p.prazo ?? 25_000)) { parcial = "Faltou tempo para as páginas seguintes."; break } const m = await graph("ads_archive", { ...s, after: segue }, t).catch(() => null); if (!Array.isArray(m?.data)) { parcial = "Uma página da Meta falhou."; break } todos.push(...m.data); segue = m.paging?.next ? m.paging.cursors?.after ?? null : null; if (!m.data.length) segue = null }
  // O endereço que a Meta devolve para ver o anúncio traz o acesso lá dentro: nunca o guardamos.
  const ads: Novo[] = todos.map((a: any) => { const fim = a.ad_delivery_stop_time?.slice(0, 10), ativo = !fim || fim >= hoje; return { id: String(a.id), rede: "meta", anunciante_id: String(a.page_id ?? ""), anunciante: a.page_name ?? "", texto: a.ad_creative_bodies?.[0], titulo: /^(https?:\/\/)?[\w.-]+\.\w{2,}\/?$/.test(a.ad_creative_link_titles?.[0] ?? "") ? "" : a.ad_creative_link_titles?.[0], legenda: a.ad_creative_link_captions?.[0], outros: [...new Set([...(a.ad_creative_bodies ?? []).slice(1), ...(a.ad_creative_link_titles ?? []), ...(a.ad_creative_link_descriptions ?? []), ...(a.ad_creative_link_captions ?? [])].map(String))].join(" | "), plataformas: a.publisher_platforms ?? [], paises: [...new Set([...(p.pais ? [p.pais] : []), ...quem(a).paises.map((x) => x[0])])], inicio: a.ad_delivery_start_time, fim: ativo ? null : fim, ativo, alcance: a.eu_total_reach, formato: p.formato, origem: "oficial", medidas: { ...escolhas(a), ...(quem(a).paises.length ? quem(a) : {}), ...(a.impressions?.lower_bound ? { impressoes: entre(a.impressions) } : {}), ...(a.spend?.lower_bound ? { gasto: `${entre(a.spend)} ${a.currency ?? ""}`.trim() } : {}) } } })
  return { ads, total: null, seguinte: segue, parcial, recebidos: todos.length }
}
let tk: { t: string; ate: number; de: string } | null = null
export async function tokenTikTok() {
  const k = await segredo("tiktok_key"), s = await segredo("tiktok_secret"); if (!k || !s) throw new Aviso("Falta ligar a conta do TikTok. Está em Ligações.", 412)
  if (tk && tk.ate > Date.now() && tk.de === k + s) return tk.t
  // Várias recolhas ao mesmo tempo pedem um só acesso: o TikTok recusa pedidos em simultâneo.
  return (aPedir ??= novoToken(k, s).finally(() => { aPedir = null }))
}
let aPedir: Promise<string> | null = null
async function novoToken(k: string, s: string, vez = 0): Promise<string> {
  const r = await irTikTok("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_key: k, client_secret: s, grant_type: "client_credentials" }), signal: AbortSignal.timeout(20_000) }).catch(() => null), j: any = await r?.json().catch(() => null)
  if (!j?.access_token && vez < 2) { await new Promise((x) => setTimeout(x, 900 * (vez + 1))); return novoToken(k, s, vez + 1) }
  if (!j?.access_token) throw new Aviso("O TikTok não respondeu agora.", 502, "O TikTok recusou as chaves. Confirme se o pedido de acesso já foi aprovado.")
  tk = { t: j.access_token, ate: Date.now() + ((j.expires_in ?? 7200) - 120) * 1000, de: k + s }; return tk.t
}
const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, ""), dmy = (s?: string) => (s && /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : null)
/** O que se procura num país que o TikTok não deixa escolher, quando a pessoa não escreveu nada: uma palavra na língua de lá. */
const DELA = (c: string) => (["BR", "AO", "MZ", "CV", "GW", "ST", "TL"].includes(c) ? "frete grátis" : ["MX", "AR", "CL", "CO", "PE", "UY", "PY", "BO", "EC", "VE", "CR", "PA", "DO", "GT"].includes(c) ? "envío gratis" : "free shipping")
/** Pergunta-se sempre pelo país pedido. Se o TikTok disser que não o tem, fica apontado uma semana e procura-se sem país: alguns dos que voltam passaram lá. */
export async function tiktokOficial(p0: Pedido): Promise<{ ads: Novo[]; total: number | null; seguinte: string | null; parcial?: string; aviso?: string; recebidos?: number }> {
  const nao = await ler<Record<string, string>>("tiktok_recusa", {}), fechado = (c: string) => !!nao[c] && Date.now() - Date.parse(nao[c]) < 7 * 86400_000
  if (p0.pais && !fechado(p0.pais)) { try { return await pedirTikTok(p0) } catch (e) { if (!(e instanceof Aviso) || !/not supported|country_code/i.test(e.tecnico)) throw e; await gravar("tiktok_recusa", { ...nao, [p0.pais]: new Date().toISOString() }) } }
  if (!p0.pais) return pedirTikTok(p0)
  const r = await pedirTikTok({ ...p0, pais: "", q: p0.q || DELA(p0.pais) }); return { ...r, aviso: `O TikTok não deixa escolher ${nomePais(p0.pais)} por esta porta. Procurei sem país e mostro os que lá passaram.` }
}
async function pedirTikTok(p: Pedido) {
  const dia = (n: number) => ymd(new Date(Date.now() - n * 86400_000)), pedida = p.desde ? p.desde.replace(/-/g, "") : "", { min, max, curto, maxCurto } = datasTikTok(pedida, dia)
  const f = { min, max, curto, maxCurto, pais: p.pais || undefined, estado: p.estado === "todos" ? undefined : p.estado === "parados" ? "INACTIVE" as const : "ACTIVE" as const, tipo: p.formato === "video" ? "VIDEO" as const : p.formato === "imagem" ? "IMAGES" as const : undefined, termo: p.q ? p.q.replace(/"/g, "").slice(0, 50) : undefined, seguinte: p.seguinte || undefined }
  let r = await perguntarTikTok(await tokenTikTok(), f, irTikTok)
  if (r.falha?.codigo === "access_token_invalid") { tk = null; r = await perguntarTikTok(await tokenTikTok(), f, irTikTok) }
  if (r.falha) { console.warn("tiktok", r.falha.codigo, r.falha.http, r.falha.registo); throw new Aviso(r.falha.http === 429 || /rate_limit|quota/.test(r.falha.codigo) ? "O TikTok pediu uma pausa." : "O TikTok não respondeu agora.", r.falha.http === 429 ? 429 : 502, explicar(r.falha)) }
  // O TikTok dá dez de cada vez. Se uma página falhar ou faltar tempo, fica o que chegou, marcado como parcial, com o sítio onde continuar.
  if (!Array.isArray(r.data?.ads) && r.data?.has_more === undefined && Object.keys(r.data ?? {}).length) throw new Aviso("O TikTok respondeu de uma forma que não percebi. Nada foi apagado.", 502)
  const comeco = Date.now(), quer = p.paginas ?? 5; let feitas = 1, parcial = r.simples ? "O TikTok só aceitou um pedido mais simples." : "", segue: string | null = !r.simples && r.data?.has_more ? r.data.search_id ?? null : null; const todos: any[] = [...(r.data?.ads ?? [])]
  while (segue && feitas < quer) {
    if (Date.now() - comeco > (p.prazo ?? 18_000)) { parcial = "Faltou tempo para as páginas seguintes."; break }
    const m = await perguntarTikTok(await tokenTikTok(), { ...f, seguinte: segue }, irTikTok); if (!m.data) { parcial = `A página ${feitas + 1} do TikTok falhou.`; break }
    todos.push(...(m.data.ads ?? [])); feitas++; segue = m.data.has_more ? m.data.search_id ?? segue : null; if (!m.data.ads?.length) break
  }
  const n = (x: any) => { const m = /([\d.]+)\s*([KM]?)/i.exec(String(x ?? "")); return m ? Math.round(Number(m[1]) * ({ K: 1e3, M: 1e6 } as any)[m[2].toUpperCase()] || Number(m[1])) : null }
  let ads: Novo[] = todos.filter((x: any) => x?.ad?.id).map((x: any) => { const a = x.ad, d = x.advertiser ?? {}, v = a.videos?.[0]?.url, ativo = String(a.status).toLowerCase() === "active"; return { id: String(a.id), rede: "tiktok", anunciante_id: String(d.business_id ?? d.buisness_id ?? ""), anunciante: d.business_name ?? "", plataformas: ["tiktok"], paises: p.pais ? [p.pais] : [], inicio: dmy(a.first_shown_date), fim: ativo ? null : dmy(a.last_shown_date), ativo, alcance: n(a.reach?.unique_users_seen), formato: v ? "video" : a.image_urls?.length ? "imagem" : "texto", media: v ? [{ tipo: "video", url: v }] : (a.image_urls ?? []).map((url: string) => ({ tipo: "imagem", url })), origem: "oficial", ...(/[-–]/.test(String(a.reach?.unique_users_seen ?? "")) ? { medidas: { alcanceFaixa: String(a.reach.unique_users_seen).slice(0, 30) } } : {}) } })
  if (r.simples) ads = ads.filter((a) => (!f.estado || a.ativo === (f.estado === "ACTIVE")) && (!f.tipo || a.formato === (f.tipo === "VIDEO" ? "video" : "imagem")))
  return { ads, total: null, seguinte: segue, parcial, recebidos: todos.length }
}
