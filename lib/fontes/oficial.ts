import "server-only"
import { createHmac } from "node:crypto"
import { guardarSegredo, segredo } from "../cofre"
import { q } from "../db"
import { Aviso } from "../aviso"
import { TIKTOK, UE } from "../regioes"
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
async function tokenTikTok() {
  const k = await segredo("tiktok_key"), s = await segredo("tiktok_secret"); if (!k || !s) throw new Aviso("Falta ligar a conta do TikTok. Está em Ligações.", 412)
  if (tk && tk.ate > Date.now() && tk.de === k) return tk.t
  const r = await fetch("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_key: k, client_secret: s, grant_type: "client_credentials" }), signal: AbortSignal.timeout(20_000) }).catch(() => null), j: any = await r?.json().catch(() => null)
  if (!j?.access_token) throw new Aviso("O TikTok recusou as chaves. Confirme se o pedido de acesso já foi aprovado.", 502)
  tk = { t: j.access_token, ate: Date.now() + ((j.expires_in ?? 7200) - 120) * 1000, de: k }; return tk.t
}
const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, ""), dmy = (s?: string) => (s && /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}` : null)
export async function tiktokOficial(p: Pedido) {
  if (p.pais && !TIKTOK.includes(p.pais)) return { ads: [], total: 0, seguinte: null }
  const t = await tokenTikTok(), min = p.desde ? p.desde.replace(/-/g, "") : ymd(new Date(Date.now() - 360 * 86400_000))
  const r = await fetch("https://open.tiktokapis.com/v2/research/adlib/ad/query/?fields=ad.id,ad.first_shown_date,ad.last_shown_date,ad.status,ad.videos,ad.image_urls,ad.reach,advertiser.business_id,advertiser.business_name", { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({ filters: { ad_published_date_range: { min, max: ymd(new Date()) }, ...(p.pais ? { country_code_list: [p.pais] } : {}), ...(p.estado === "todos" ? {} : { ad_status: p.estado === "parados" ? "INACTIVE" : "ACTIVE" }), ...(p.formato === "video" ? { ad_type: "VIDEO" } : p.formato === "imagem" ? { ad_type: "IMAGES" } : {}) }, ...(p.q ? { search_term: p.q.replace(/"/g, "").slice(0, 50) } : {}), max_count: 10, ...(p.seguinte ? { search_id: p.seguinte } : {}) }) }).catch(() => null), j: any = await r?.json().catch(() => null)
  if (!j || (j.error?.code && j.error.code !== "ok")) throw new Aviso("O TikTok recusou a pesquisa. Confirme a ligação em Ligações.", 502)
  const n = (x: any) => { const m = /([\d.]+)\s*([KM]?)/i.exec(String(x ?? "")); return m ? Math.round(Number(m[1]) * ({ K: 1e3, M: 1e6 } as any)[m[2].toUpperCase()] || Number(m[1])) : null }
  const ads: Novo[] = (j.data?.ads ?? []).map((x: any, i: number) => { const a = x.ad ?? {}, d = x.advertiser ?? {}, v = a.videos?.[0]?.url, ativo = a.status === "active"; return { id: String(a.id), rede: "tiktok", anunciante_id: String(d.business_id ?? ""), anunciante: d.business_name ?? "", plataformas: ["tiktok"], paises: p.pais ? [p.pais] : [], inicio: dmy(a.first_shown_date), fim: ativo ? null : dmy(a.last_shown_date), ativo, alcance: n(a.reach?.unique_users_seen), formato: v ? "video" : "imagem", media: v ? [{ tipo: "video", url: v }] : (a.image_urls ?? []).map((url: string) => ({ tipo: "imagem", url })), origem: "oficial" } })
  return { ads, total: null, seguinte: j.data?.has_more ? (j.data.search_id as string) : null }
}
