import "server-only"
import { segredo } from "../cofre"
import { ler, q } from "../db"
import { quem } from "../quem"
import { Aviso } from "../aviso"
import { insistir } from "./rede"
import { TIKTOK } from "../regioes"
import type { Detalhes, Media, Novo } from "../ads"

// SearchApi.io: traz a biblioteca da Meta de qualquer país, e a do TikTok na Europa. É um serviço pago de outra empresa.
const URLB = "https://www.searchapi.io/api/v1/search"
export const FONTE = "mundial"
/** Conta antes de gastar, numa só ida à base: dois pedidos ao mesmo tempo não passam o limite. */
export async function gastou(fonte: string) {
  const c = quem.getStore(), max = await ler<number>("limite_diario", 30), meu = c?.papel === "membro" ? c.limites?.pagas ?? (await ler<number>("limite_membro", 10)) : max
  const r = await q("insert into gastos (fonte, conta, n) select $1, $2, 1 where (select coalesce(sum(n), 0) from gastos where dia = current_date and fonte = $1) < $3::int and $4::int > 0 on conflict (dia, fonte, conta) do update set n = gastos.n + 1 where gastos.n < $4::int returning n", [fonte, c?.id ?? "", max, meu])
  if (!r.length) throw new Aviso("Chegou ao limite de pesquisas pagas de hoje. O dono pode mudá-lo em Ligações.", 429)
}
const irMundial = insistir("mundial", { tempo: 40_000, prazo: 50_000 })
async function pedir(p: Record<string, string>) {
  const chave = await segredo("mundial"); if (!chave) throw new Aviso("Falta a chave da fonte mundial. Junte-a em Ligações.", 412)
  await gastou(FONTE)
  const r = await irMundial(`${URLB}?${new URLSearchParams(p)}`, { headers: { Authorization: `Bearer ${chave}` }, signal: AbortSignal.timeout(45_000), cache: "no-store" }).catch(() => null)
  if (!r) throw new Aviso("A fonte mundial não respondeu a tempo. Tente outra vez.", 504)
  if (r.status === 401 || r.status === 403) throw new Aviso("A fonte mundial recusou a chave. Confirme-a em Ligações.", 502)
  if (r.status === 429) throw new Aviso("Acabaram as pesquisas do seu plano na fonte mundial, ou foram muitas seguidas.", 429)
  const j: any = await r.json().catch(() => null)
  if (!r.ok && !/any results|no results/i.test(j?.error ?? "")) throw new Aviso("A fonte mundial devolveu um erro. Tente outra vez daqui a pouco.", 502)
  if (r.ok && !j) throw new Aviso("A fonte mundial respondeu de uma forma que não percebi. Nada foi apagado.", 502)
  return j ?? {}
}
const data = (x: any) => { if (!x) return null; const d = typeof x === "number" || /^\d{9,13}$/.test(x) ? new Date(Number(x) * (Number(x) < 1e11 ? 1000 : 1)) : new Date(x); return Number.isNaN(+d) ? null : d.toISOString().slice(0, 10) }
const txt = (x: any): string => (typeof x === "string" ? x : typeof x?.text === "string" ? x.text : "")
const vazio = (s: string) => (/\{\{.*?\}\}/.test(s) ? "" : s)

export function lerMeta(a: any, i: number, pais: string, dono?: { id: string; total: number | null }): Novo {
  const s = a.snapshot ?? {}, cs: any[] = Array.isArray(s.cards) ? s.cards : [], c = cs[0] ?? {}, media: Media[] = []
  const img = (x: any) => { const u = typeof x === "string" ? x : x?.original_image_url || x?.resized_image_url || x?.url; if (u) media.push({ tipo: "imagem", url: u }) }
  const vid = (x: any) => { const u = x?.video_hd_url || x?.video_sd_url, capa = x?.video_preview_image_url; if (u) media.push({ tipo: "video", url: u, capa }); else if (capa) media.push({ tipo: "imagem", url: capa }) }
  for (const v of s.videos ?? []) vid(v)
  for (const v of s.images ?? []) img(v)
  for (const v of cs) { vid(v); if (!v.video_hd_url && !v.video_sd_url) img(v) }
  const fim = a.is_active ? null : data(a.end_date)
  return { id: String(a.ad_archive_id ?? ""), rede: "meta", anunciante_id: String(a.page_id ?? s.page_id ?? ""), anunciante: a.page_name ?? s.page_name ?? "", perfil: s.page_profile_uri, texto: vazio(txt(s.body)) || txt(c.body), titulo: vazio(txt(s.title)) || txt(c.title), cta: s.cta_text ?? c.cta_text, link: s.link_url || c.link_url, legenda: s.caption || c.caption,
    plataformas: (a.publisher_platform ?? []).map((x: string) => x.toLowerCase()), paises: [...(pais && pais !== "ALL" ? [pais] : []), ...(Array.isArray(a.targeted_or_reached_countries) ? a.targeted_or_reached_countries : [])], inicio: data(a.start_date), fim, ativo: !!a.is_active, versoes: a.collation_count ?? 1, posicao: i + 1, colecao: a.collation_id ? String(a.collation_id) : "",
    formato: media.some((m) => m.tipo === "video") ? "video" : cs.length > 1 ? "carrossel" : media.length ? "imagem" : "", media, links: [...cs.map((x) => x.link_url), ...(s.extra_links ?? [])].filter(Boolean), origem: "mundial", medidas: { ...(a.impressions_with_index?.impressions_text ? { impressoes: String(a.impressions_with_index.impressions_text).slice(0, 40) } : {}), ...(typeof a.spend === "string" && a.spend ? { gasto: [a.spend, a.currency].filter(Boolean).join(" ").slice(0, 40) } : {}) }, total: dono && String(a.page_id) === dono.id ? dono.total : null }
}
export function lerTikTok(a: any, i: number, pais: string): Novo {
  const fim = data(a.last_shown_datetime), ativo = !!fim && Date.now() - Date.parse(fim) < 3 * 86400_000
  const media: Media[] = a.video_link ? [{ tipo: "video", url: a.video_link, capa: a.cover_image }] : (a.image_urls ?? []).map((url: string) => ({ tipo: "imagem", url }))
  return { id: String(a.id ?? ""), rede: "tiktok", anunciante_id: String(a.advertiser_id ?? ""), anunciante: a.advertiser ?? "", titulo: a.title ?? "", plataformas: ["tiktok"], paises: pais ? [pais] : [], inicio: data(a.first_shown_datetime), fim: ativo ? null : fim, ativo, alcance: a.estimated_audience_min ?? null, posicao: i + 1, formato: a.format === "video" || a.video_link ? "video" : "imagem", media, origem: "mundial", ...(a.estimated_audience_min != null && a.estimated_audience_max != null ? { medidas: { alcanceFaixa: `${a.estimated_audience_min}-${a.estimated_audience_max}` } } : {}) }
}
export interface Pedido { q?: string; pais?: string; pagina_id?: string; plataforma?: string; estado?: string; formato?: string; desde?: string; ordem?: "novos" | "forca"; seguinte?: string; paginas?: number; prazo?: number }
export async function metaMundial(p: Pedido) {
  const s: Record<string, string> = { engine: "meta_ad_library", country: p.pais || "ALL", active_status: p.estado === "parados" ? "inactive" : p.estado === "todos" ? "all" : "active", sort_by: p.ordem === "novos" ? "most_recent" : "impressions_high_to_low" }
  if (p.q) s.q = p.q; if (p.pagina_id) s.page_id = p.pagina_id; if (p.plataforma) s.platforms = p.plataforma; if (p.formato === "video" || p.formato === "imagem") s.media_type = p.formato === "video" ? "video" : "image"
  if (p.desde) s.start_date = p.desde; if (p.seguinte) s.next_page_token = p.seguinte
  const j = await pedir(s), total = Number(j.search_information?.total_results) || null
  const dono = p.pagina_id && s.active_status === "active" && !p.q && !p.desde && !p.plataforma && s.country === "ALL" ? { id: p.pagina_id, total } : undefined
  return { ads: (j.ads ?? []).map((a: any, i: number) => lerMeta(a, i, p.pais ?? "", dono)) as Novo[], total, seguinte: (j.pagination?.next_page_token as string) ?? null }
}
export async function tiktokMundial(p: Pedido) {
  if (p.pais && !TIKTOK.includes(p.pais)) return { ads: [], total: 0, seguinte: null }
  const s: Record<string, string> = { engine: "tiktok_ads_library", country: p.pais || "all", sort_by: p.ordem === "novos" ? "published_date_newest_to_oldest" : "unique_users_seen_high_to_low" }
  if (p.q) s.q = p.q; if (p.formato === "video" || p.formato === "imagem") s.ad_format = p.formato === "video" ? "video" : "image"; if (p.desde) s.time_period = `${p.desde}..${new Date().toISOString().slice(0, 10)}`; if (p.seguinte) s.next_page_token = p.seguinte
  const j = await pedir(s)
  return { ads: (j.ads ?? []).map((a: any, i: number) => lerTikTok(a, i, p.pais ?? "")) as Novo[], total: Number(j.search_information?.total_results) || null, seguinte: (j.pagination?.next_page_token as string) ?? null }
}

/** Creative Center: os 20 anúncios do TikTok com melhor desempenho num país, incluindo Estados Unidos, Brasil e México. Não aceita palavra. */
export async function topTikTok(p: Pedido) {
  const j = await pedir({ engine: "tiktok_creative_center", data_type: "top_ads", ...(p.pais ? { country: p.pais } : {}), time_period: p.desde && Date.now() - Date.parse(p.desde) < 8 * 86400_000 ? "last_7_days" : "last_30_days", sort_by: p.ordem === "novos" ? "for_you" : "ctr", num: "20" })
  return { ads: (j.ads ?? []).map((a: any, i: number) => lerTopo(a, i, p.pais ?? "")) as Novo[], total: Number(j.search_information?.total_results) || null, seguinte: null }
}
const nm = (x: any) => (x != null && x !== "" && Number.isFinite(Number(x)) ? Number(x) : null)
export function lerTopo(a: any, i: number, pais: string): Novo {
  const url = Object.values(a.video_links ?? {}).find((x) => typeof x === "string") ?? a.video_link
  return { id: String(a.id ?? ""), rede: "tiktok", anunciante_id: a.brand_name ? `n:${a.brand_name}`.slice(0, 60) : "", anunciante: a.brand_name || "Marca não indicada", titulo: a.title ?? "", plataformas: ["tiktok"], paises: pais ? [pais] : [], ativo: true, posicao: i + 1, formato: "video", media: url ? [{ tipo: "video", url: String(url), capa: a.thumbnail }] : a.thumbnail ? [{ tipo: "imagem", url: a.thumbnail }] : [], origem: "centro", top: { ctr: nm(a.ctr_percentile), gostos: nm(a.likes), comentarios: nm(a.comments), partilhas: nm(a.shares), orcamento: String(a.budget ?? "").slice(0, 20), objetivo: String(a.objective ?? "").slice(0, 60), setor: String(a.industry ?? "").slice(0, 80) } }
}

/** Alcance, idades e países de um anúncio. A rede só os publica para o que foi mostrado na Europa e no Reino Unido. */
export function lerDetalhes(j: any): Detalhes {
  const t = j.transparency_by_location ?? {}, ls = [t.eu_transparency ?? j.aaa_info, t.uk_transparency].filter(Boolean), num = (x: any) => (Number.isFinite(Number(x)) && x != null && x !== "" ? Number(x) : null), paises = new Map<string, number>(), id = new Map<string, [number, number]>()
  let alcance: number | null = null
  for (const l of ls) { const n = num(l.eu_total_reach ?? l.total_reach); if (n != null) alcance = (alcance ?? 0) + n; for (const c of l.age_country_gender_reach_breakdown ?? []) for (const g of c.age_gender_breakdowns ?? []) { const m = num(g.male) ?? 0, f = num(g.female) ?? 0, u = num(g.unknown) ?? 0; paises.set(c.country, (paises.get(c.country) ?? 0) + m + f + u); const a = id.get(g.age_range) ?? [0, 0]; id.set(g.age_range, [a[0] + f, a[1] + m]) } }
  const p = j.advertiser?.ad_library_page_info?.page_info ?? {}, a0 = ls[0] ?? {}, idade = a0.age_audience, gen = String(a0.gender_audience ?? "")
  return { em: new Date().toISOString().slice(0, 10), alcance, paises: [...paises].sort((a, b) => b[1] - a[1]).slice(0, 12), idades: [...id].filter((x) => /^\d/.test(x[0])).sort((a, b) => a[0].localeCompare(b[0])).map(([k, [f, m]]) => [k, f, m]), publico: [idade?.min ? `${idade.min} a ${idade.max ?? 65} anos` : "", /^(women|female)/i.test(gen) ? "mulheres" : /^(men|male)/i.test(gen) ? "homens" : gen ? "homens e mulheres" : ""].filter(Boolean).join(", "), seguidores: num(p.ig_followers), gostos: num(p.likes), pagador: String(a0.payer_beneficiary_data?.[0]?.payer ?? "").slice(0, 120) }
}
export const detalhesMundial = async (id: string) => lerDetalhes(await pedir({ engine: "meta_ad_library_ad_details", ad_archive_id: id }))
export interface PaginaFb { id: string; nome: string; gostos: number | null; tipo: string; alias: string; instagram: string; vistos: number }
/** Páginas com este nome. É a mesma lista que a biblioteca da Meta sugere. */
export async function paginasMundial(t: string): Promise<PaginaFb[]> { const j = await pedir({ engine: "meta_ad_library_page_search", q: t, country: "ALL" }); return (j.page_results ?? []).filter((x: any) => /^\d{4,25}$/.test(String(x.page_id))).slice(0, 12).map((x: any) => ({ id: String(x.page_id), nome: String(x.name ?? "").slice(0, 120), gostos: Number.isFinite(Number(x.likes)) ? Number(x.likes) : null, tipo: String(x.category ?? "").slice(0, 60), alias: String(x.page_alias ?? ""), instagram: String(x.ig_username ?? ""), vistos: 0 })) }
const junta = (x: any, ks: [string, string][]) => { const l: any[] = Array.isArray(x) ? x : x ? [x] : [], s = new Set<string>(); for (const i of l) for (const [k, t] of ks) if (i?.[k] === true || i?.[k] === "true") s.add(t); return [...s] }
/** O que o TikTok publica de um anúncio visto na Europa: quem escolheu, quantos viram e, muitas vezes, para onde leva. */
export async function detalhesTikTok(id: string): Promise<{ d: Detalhes; link: string; cta: string }> {
  const j = await pedir({ engine: "tiktok_ads_library_ad_details", ad_id: id }), a = j.ad ?? {}, t = j.targeting ?? a.targeting ?? {}, num = (x: any) => { const n = Number(typeof x === "string" ? x.replace(/[^\d.]/g, "") : x); return x != null && x !== "" && Number.isFinite(n) ? n : null }, reg: any[] = t.location?.impressions_by_region ?? []
  const idades = Array.isArray(t.age) ? [...new Set(t.age.flatMap((x: any) => Object.entries(x).filter(([k, v]) => /^\d/.test(k) && (v === true || v === "true")).map(([k]) => k)))].sort() as string[] : [], sexo = junta(t.gender, [["female", "mulheres"], ["male", "homens"]]), rch = j.reach?.estimated_audience ?? j.estimated_audience ?? a.estimated_audience ?? {}
  return { link: String(j.external_link ?? a.external_link ?? j.links?.external_link ?? ""), cta: String(a.call_to_action ?? ""), d: { em: new Date().toISOString().slice(0, 10), alcance: num(rch.min ?? rch), paises: reg.map((x) => [String(x.region ?? x.country ?? ""), num(x.impressions ?? x.count) ?? 0] as [string, number]).filter((x) => /^[A-Z]{2}$/.test(x[0])).sort((x, y) => y[1] - x[1]).slice(0, 12), idades: [], faixas: idades.join(", "), publico: sexo.length === 2 ? "homens e mulheres" : sexo.length ? `só ${sexo[0]}` : "", seguidores: null, gostos: null, pagador: String(j.advertiser?.sponsor ?? j.advertiser?.name ?? "").slice(0, 120), objetivo: String(a.advertising_objective ?? "").slice(0, 60), sistemas: (Array.isArray(t.operating_systems) ? t.operating_systems : []).map(String).join(", ").slice(0, 60), lista: t.audience_list ? String(typeof t.audience_list === "string" ? t.audience_list : "sim").slice(0, 60) : "" } }
}
