import "server-only"
import { createHmac } from "node:crypto"
import { guardarSegredo, segredo } from "../cofre"
import { q } from "../db"
import { Aviso } from "../aviso"
import { TIKTOK_OFICIAL, UE } from "../regioes"
import { datasTikTok, explicar, perguntarTikTok } from "./tiktok"
import type { Novo } from "../ads"
import type { Pedido } from "./mundial"

const G = "https://graph.facebook.com/v26.0"
const CAMPOS = "id,page_id,page_name,ad_creative_bodies,ad_creative_link_titles,ad_creative_link_captions,ad_delivery_start_time,ad_delivery_stop_time,publisher_platforms,eu_total_reach"
const prova = async (t: string) => { const s = await segredo("meta_secret"); return s ? { appsecret_proof: createHmac("sha256", s).update(t).digest("hex") } : ({} as Record<string, string>) }
async function graph(caminho: string, p: Record<string, string>, token?: string) {
  const r = await fetch(`${G}/${caminho}?${new URLSearchParams(p)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(30_000), cache: "no-store" }).catch(() => null), j: any = await r?.json().catch(() => null)
  if (!r || !j) throw new Aviso("A Meta não respondeu. Tente outra vez.", 504)
  if (j.error) { const c = j.error.code; throw new Aviso(c === 190 ? "O acesso da Meta expirou ou está errado. Crie outro em Ligações." : c === 613 || c === 4 ? "A Meta pediu uma pausa: muitas pesquisas seguidas. Espere uns minutos." : c === 10 || j.error.error_subcode === 2332002 ? "A sua conta ainda não confirmou a identidade em facebook.com/ID, ou não aceitou as condições da Biblioteca de Anúncios." : "A Meta recusou o pedido. Confirme a ligação em Ligações.", 502) }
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
  const paises = p.pais ? [p.pais] : UE; if (p.pais && !UE.includes(p.pais)) return { ads: [], total: null, seguinte: null }
  const s: Record<string, string> = { ad_reached_countries: JSON.stringify(paises), ad_active_status: p.estado === "parados" ? "INACTIVE" : p.estado === "todos" ? "ALL" : "ACTIVE", ad_type: "ALL", fields: CAMPOS, limit: "50", ...(await prova(t)) }
  if (p.q) { const exata = /^".*"$/.test(p.q); s.search_terms = p.q.replace(/"/g, "").slice(0, 100); if (exata) s.search_type = "KEYWORD_EXACT_PHRASE" }
  if (p.pagina_id) s.search_page_ids = JSON.stringify([p.pagina_id]); if (p.plataforma) s.publisher_platforms = JSON.stringify([p.plataforma.toUpperCase()]); if (p.formato === "video" || p.formato === "imagem") s.media_type = p.formato === "video" ? "VIDEO" : "IMAGE"; if (p.desde) s.ad_delivery_date_min = p.desde; if (p.seguinte) s.after = p.seguinte
  const j = await graph("ads_archive", s, t), hoje = new Date().toISOString().slice(0, 10)
  // O endereço que a Meta devolve para ver o anúncio traz o acesso lá dentro: nunca o guardamos.
  const ads: Novo[] = (j.data ?? []).map((a: any) => { const fim = a.ad_delivery_stop_time?.slice(0, 10), ativo = !fim || fim >= hoje; return { id: String(a.id), rede: "meta", anunciante_id: String(a.page_id ?? ""), anunciante: a.page_name ?? "", texto: a.ad_creative_bodies?.[0], titulo: a.ad_creative_link_titles?.[0], legenda: a.ad_creative_link_captions?.[0], plataformas: a.publisher_platforms ?? [], paises: p.pais ? [p.pais] : [], inicio: a.ad_delivery_start_time, fim: ativo ? null : fim, ativo, alcance: a.eu_total_reach, formato: p.formato, origem: "oficial" } })
  return { ads, total: null, seguinte: (j.paging?.next ? j.paging.cursors?.after : null) as string | null }
}
let tk: { t: string; ate: number; de: string } | null = null
export async function tokenTikTok() {
  const k = await segredo("tiktok_key"), s = await segredo("tiktok_secret"); if (!k || !s) throw new Aviso("Falta ligar a conta do TikTok. Está em Ligações.", 412)
  if (tk && tk.ate > Date.now() && tk.de === k + s) return tk.t
  const r = await fetch("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_key: k, client_secret: s, grant_type: "client_credentials" }), signal: AbortSignal.timeout(20_000) }).catch(() => null), j: any = await r?.json().catch(() => null)
  if (!j?.access_token) throw new Aviso("O TikTok recusou as chaves. Confirme se o pedido de acesso já foi aprovado.", 502)
  tk = { t: j.access_token, ate: Date.now() + ((j.expires_in ?? 7200) - 120) * 1000, de: k + s }; return tk.t
}
const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, ""), dmy = (s?: string) => (s && /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : null)
export async function tiktokOficial(p: Pedido) {
  if (p.pais && !TIKTOK_OFICIAL.includes(p.pais)) return { ads: [], total: 0, seguinte: null }
  const dia = (n: number) => ymd(new Date(Date.now() - n * 86400_000)), pedida = p.desde ? p.desde.replace(/-/g, "") : "", { min, max, curto, maxCurto } = datasTikTok(pedida, dia)
  const f = { min, max, curto, maxCurto, pais: p.pais || undefined, estado: p.estado === "todos" ? undefined : p.estado === "parados" ? "INACTIVE" as const : "ACTIVE" as const, tipo: p.formato === "video" ? "VIDEO" as const : p.formato === "imagem" ? "IMAGES" as const : undefined, termo: p.q ? p.q.replace(/"/g, "").slice(0, 50) : undefined, seguinte: p.seguinte || undefined }
  let r = await perguntarTikTok(await tokenTikTok(), f)
  if (r.falha?.codigo === "access_token_invalid") { tk = null; r = await perguntarTikTok(await tokenTikTok(), f) }
  if (r.falha) { console.warn("tiktok", r.falha.codigo, r.falha.http, r.falha.registo); throw new Aviso(explicar(r.falha), 502) }
  // O TikTok dá dez de cada vez: juntam-se até três páginas, se houver tempo.
  const inicio = Date.now(); for (let i = 0; i < 2 && !p.seguinte && !r.simples && r.data?.has_more && r.data.search_id && Date.now() - inicio < 12_000; i++) { const m = await perguntarTikTok(await tokenTikTok(), { ...f, seguinte: r.data.search_id }); if (!m.data) break; r = { data: { ...m.data, ads: [...(r.data.ads ?? []), ...(m.data.ads ?? [])] }, simples: false } }
  const n = (x: any) => { const m = /([\d.]+)\s*([KM]?)/i.exec(String(x ?? "")); return m ? Math.round(Number(m[1]) * ({ K: 1e3, M: 1e6 } as any)[m[2].toUpperCase()] || Number(m[1])) : null }
  let ads: Novo[] = (r.data?.ads ?? []).filter((x: any) => x?.ad?.id).map((x: any) => { const a = x.ad, d = x.advertiser ?? {}, v = a.videos?.[0]?.url, ativo = String(a.status).toLowerCase() === "active"; return { id: String(a.id), rede: "tiktok", anunciante_id: String(d.business_id ?? d.buisness_id ?? ""), anunciante: d.business_name ?? "", plataformas: ["tiktok"], paises: p.pais ? [p.pais] : [], inicio: dmy(a.first_shown_date), fim: ativo ? null : dmy(a.last_shown_date), ativo, alcance: n(a.reach?.unique_users_seen), formato: v ? "video" : a.image_urls?.length ? "imagem" : "texto", media: v ? [{ tipo: "video", url: v }] : (a.image_urls ?? []).map((url: string) => ({ tipo: "imagem", url })), origem: "oficial" } })
  if (r.simples) ads = ads.filter((a) => (!f.estado || a.ativo === (f.estado === "ACTIVE")) && (!f.tipo || a.formato === (f.tipo === "VIDEO" ? "video" : "imagem")))
  return { ads, total: null, seguinte: !r.simples && r.data?.has_more ? (r.data.search_id as string) : null }
}
