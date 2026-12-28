/** A conversa com a Commercial Content API do TikTok. Não toca na base nem nas chaves, para se poder testar sozinha. */
const URL_ = "https://open.tiktokapis.com/v2/research/adlib/ad/query/?fields=ad.id,ad.first_shown_date,ad.last_shown_date,ad.status,ad.videos,ad.image_urls,ad.reach,advertiser.business_id,advertiser.business_name"
export type Falha = { codigo: string; http: number; registo: string; texto: string }
export type Filtros = { min: string; max: string; curto: string; maxCurto: string; pais?: string; estado?: "ACTIVE" | "INACTIVE"; tipo?: "VIDEO" | "IMAGES"; termo?: string; seguinte?: string }
/** O TikTok só aceita datas até ontem. O pedido leve recua mais um dia, por causa dos fusos horários. */
export const datasTikTok = (pedida: string, dia: (n: number) => string) => ({ min: [pedida, dia(360)].sort()[1] > dia(1) ? dia(1) : [pedida, dia(360)].sort()[1], max: dia(1), curto: dia(90), maxCurto: dia(2) })
const corpo = (f: Filtros, simples: boolean) => ({ filters: { ad_published_date_range: { min: simples && f.curto > f.min ? f.curto : f.min > f.maxCurto ? f.maxCurto : f.min, max: simples ? f.maxCurto : f.max }, ...(f.pais ? (simples ? { country_code: f.pais } : { country_code_list: [f.pais] }) : {}), ...(simples ? {} : { ...(f.estado ? { ad_status: f.estado } : {}), ...(f.tipo ? { ad_type: f.tipo } : {}) }) }, ...(f.termo ? { search_term: f.termo } : {}), max_count: 10, ...(f.seguinte ? { search_id: f.seguinte } : {}) })
/** Os números de anunciante podem ter mais algarismos do que o JavaScript guarda: lêem-se como texto. */
export const lerJson = (t: string) => { try { return JSON.parse(t.replace(/([:[,]\s*)(\d{16,})(?=\s*[,}\]])/g, '$1"$2"')) } catch { return null } }
async function uma(token: string, f: Filtros, simples: boolean, buscar: typeof fetch): Promise<{ data?: any; falha?: Falha }> {
  const r = await buscar(URL_, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(corpo(f, simples)), signal: AbortSignal.timeout(16_000), cache: "no-store" }).catch(() => null)
  if (!r) return { falha: { codigo: "sem_resposta", http: 0, registo: "", texto: "" } }
  const j = lerJson(await r.text().catch(() => "")), e = j?.error
  if (j && r.ok && (!e?.code || e.code === "ok")) return { data: j.data ?? {} }
  return { falha: { codigo: String(e?.code || `http_${r.status}`).slice(0, 60), http: r.status, registo: String(e?.log_id ?? "").slice(0, 60), texto: String(e?.message ?? "").split(token).join("…").slice(0, 200) } }
}
/** Pergunta uma vez; se o TikTok não gostar do pedido ou não responder, tenta outra vez com um pedido mais leve. O que o pedido leve não filtra, filtra-se em casa. */
export async function perguntarTikTok(token: string, f: Filtros, buscar: typeof fetch = fetch) {
  const a = await uma(token, f, false, buscar); if (a.data) return { data: a.data, simples: false }
  const c = a.falha!; if (f.seguinte || !(c.codigo.startsWith("invalid_param") || c.codigo === "internal_error" || c.codigo === "sem_resposta" || c.http >= 500)) return { falha: c }
  const b = await uma(token, f, true, buscar); return b.data ? { data: b.data, simples: true } : { falha: b.falha! }
}
export function explicar(f: Falha) {
  const c = f.codigo, t = c === "scope_not_authorized" || c === "scope_permission_missed" ? "As chaves estão certas, mas o TikTok ainda não lhes deu acesso aos anúncios. Confirme que copiou as do projeto aprovado em developers.tiktok.com/research. Se a aprovação é recente, tente outra vez mais tarde."
    : c === "access_token_invalid" ? "O TikTok não aceitou o acesso. Copie as duas chaves outra vez e guarde."
    : c === "rate_limit_exceeded" || c.includes("quota") || f.http === 429 ? "O TikTok pediu uma pausa: já se fizeram muitas pesquisas. Tente mais tarde."
    : c === "sem_resposta" || c === "internal_error" || f.http >= 500 ? "As chaves estão certas, mas o TikTok não conseguiu responder agora. Tente daqui a uns minutos."
    : "As chaves estão certas, mas o TikTok recusou a pesquisa."
  return `${t} (Código: ${c}${f.texto ? `, “${f.texto}”` : ""}${f.registo ? `, registo ${f.registo}` : ""})`
}

const CAMPOS = "ad.id,ad.videos,ad.image_urls,ad.title,ad.external_url,ad.download_url,ad.call_to_action,ad.advertising_objective,ad.reach,ad_group.targeting_info,advertiser.paid_for_by"
export interface Ficha { alcanceFaixa: string; media: { tipo: "video" | "imagem"; url: string }[]; titulo: string; link: string; cta: string; alcance: number | null; paises: string[]; vistos: [string, number][]; idades: [string, number, number][]; faixas: string; publico: string; pagador: string; objetivo: string }
/** "10K", "1.2M" ou "1K-10K": fica o número de baixo, para nunca prometer a mais. */
export const contas = (x: unknown) => { const m = /([\d.,]+)\s*([KM]?)/i.exec(String(x ?? "")); if (!m) return null; const v = Number(m[1].replace(/,/g, "")) * ({ K: 1e3, M: 1e6 }[m[2].toUpperCase()] ?? 1); return Number.isFinite(v) ? Math.round(v) : null }
export function lerFicha(d: any): Ficha {
  const a = d?.ad ?? {}, t = d?.ad_group?.targeting_info ?? {}, v = d?.advertiser ?? {}, sim = (x: any) => Object.entries(x && typeof x === "object" && !Array.isArray(x) ? x : {}).filter(([, y]) => y === true || y === "true").map(([k]) => k)
  const antigos = Object.entries(a.reach?.unique_users_seen_by_country ?? {}).map(([region, unique_users_seen]) => ({ region, unique_users_seen })), quebra: any[] = a.reach?.unique_users_seen_breakdowns?.length ? a.reach.unique_users_seen_breakdowns : antigos
  const vistos = quebra.map((x) => [String(x.region ?? "").toUpperCase(), contas(x.unique_users_seen) ?? 0] as [string, number]).filter((x) => /^[A-Z]{2}$/.test(x[0])).sort((x, y) => y[1] - x[1]), id = new Map<string, [number, number]>()
  for (const r of quebra) for (const b of r.breakdowns ?? []) { const k = String(b.age ?? ""), n = contas(b.unique_users_seen) ?? 0; if (!/^\d/.test(k)) continue; const y = id.get(k) ?? [0, 0]; if (/^f/i.test(b.gender ?? "")) y[0] += n; else if (/^m/i.test(b.gender ?? "")) y[1] += n; id.set(k, y) }
  const alvo = (Array.isArray(t.country) ? t.country : []).map(String).filter((x: string) => /^[A-Z]{2}$/.test(x)), sexo = sim(t.gender).map((x) => (/^f/i.test(x) ? "mulheres" : /^m/i.test(x) ? "homens" : "")).filter(Boolean)
  const vd = (a.videos ?? a.ad_videos ?? []).map((x: any) => x?.url).filter((x: unknown) => /^https:/.test(String(x)))
  return { media: vd.length ? vd.slice(0, 1).map((url: string) => ({ tipo: "video" as const, url })) : (a.image_urls ?? []).filter((x: unknown) => /^https:/.test(String(x))).slice(0, 12).map((url: string) => ({ tipo: "imagem" as const, url })), titulo: String(a.title ?? "").slice(0, 400), link: String(a.external_url || a.download_url || ""), alcanceFaixa: /^[\d.,KM\s–-]{1,30}$/i.test(String(a.reach?.unique_users_seen ?? "")) ? String(a.reach.unique_users_seen) : "", cta: String(a.call_to_action ?? "").slice(0, 60), alcance: contas(a.reach?.unique_users_seen), paises: (vistos.length ? vistos.map((x) => x[0]) : alvo).slice(0, 40), vistos: vistos.slice(0, 12), idades: [...id].map(([k, [f, m]]) => [k, f, m] as [string, number, number]).sort((x, y) => x[0].localeCompare(y[0])), faixas: sim(t.age).filter((x) => /^\d/.test(x)).sort().join(", "), publico: sexo.length === 2 ? "homens e mulheres" : sexo.length ? `só ${sexo[0]}` : "", pagador: String(v.paid_for_by ?? v.paid_by ?? "").slice(0, 120), objetivo: String(a.advertising_objective ?? "").slice(0, 60) }
}
/** A ficha de um anúncio: legenda, página de venda e onde foi visto. O número vai escrito à mão para não perder algarismos. */
export async function fichaTikTok(token: string, id: string, buscar: typeof fetch = fetch): Promise<{ ficha?: Ficha; falha?: Falha }> {
  if (!/^\d{5,25}$/.test(id)) return { falha: { codigo: "invalid_params", http: 400, registo: "", texto: "" } }
  const r = await buscar(`https://open.tiktokapis.com/v2/research/adlib/ad/detail/?fields=${CAMPOS}`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: `{"ad_id":${id}}`, signal: AbortSignal.timeout(10_000), cache: "no-store" }).catch(() => null)
  if (!r) return { falha: { codigo: "sem_resposta", http: 0, registo: "", texto: "" } }
  const j = lerJson(await r.text().catch(() => "")), e = j?.error
  if (j && r.ok && (!e?.code || e.code === "ok")) return { ficha: lerFicha(j.data) }
  return { falha: { codigo: String(e?.code || `http_${r.status}`).slice(0, 60), http: r.status, registo: String(e?.log_id ?? "").slice(0, 60), texto: String(e?.message ?? "").split(token).join("…").slice(0, 200) } }
}
