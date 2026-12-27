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
