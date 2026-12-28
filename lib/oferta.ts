import { PLATAFORMAS, SITES, dominioDe } from "./classificar"
const GRANDES = /(^|\.)(facebook|instagram|fb|messenger|threads|google|youtube|youtu|tiktok|twitter|x|linkedin|pinterest|amazon|shopee|mercadolivre|aliexpress|temu|bit|tinyurl|linktr)\.[a-z.]{2,6}$/
const AFILIADO = /[?&](aff|affid|aff_id|affiliate|afiliado|ref|refid|a_aid|hop|tag|partner|ap|src_aff)=/i
/** Casas que alojam páginas de muita gente: o nome da casa não diz de quem é a oferta. */
export const ALUGADAS = /(^|\.)(hotmart\.com|kiwify\.com(\.br)?|eduzz\.com|monetizze\.com\.br|braip\.com|ticto\.(com\.br|app)|cakto\.com\.br|clickbank\.net|gumroad\.com|play\.google\.com|apps\.apple\.com|wa\.me|whatsapp\.com|t\.me|m\.me|linktr\.ee|shopee\.com\.br|amazon\.com|mercadolivre\.com\.br)$/
/** A mesma oferta tem a mesma chave, venha de que página vier: site e caminho, sem marcas de campanha. */
export function chaveOferta(u: string): string {
  let x: URL; try { x = new URL(/^https?:/i.test(u) ? u : `https://${u}`) } catch { return "" }
  const h = dominioDe(x.href), c = x.pathname.replace(/\/+$/, "").toLowerCase()
  if (/(^|\.)whatsapp\.com$/.test(h) || h === "wa.me") { const n = (x.searchParams.get("phone") ?? c).replace(/\D/g, ""); return n.length > 7 ? `wa.me/${n}` : "" }
  if (h === "play.google.com") { const id = x.searchParams.get("id"); return id ? `play.google.com/${id.toLowerCase()}` : "" }
  if (!h.includes(".") || (GRANDES.test(h) && !/\/(dp|product|item|i\.)/.test(c) && h !== "apps.apple.com")) return ""
  if (ALUGADAS.test(h) && !c) return ""
  return `${h}${c}`.slice(0, 400)
}
/** Ligação de revendedor: muita gente a anunciar a mesma coisa, sem ser a mesma operação. */
export const eAfiliado = (u: string) => AFILIADO.test(u) || /(^|\.)(go\.hotmart\.com|hop\.clickbank\.net|amzn\.to|s\.shopee\.com\.br|redirect\.lojaintegrada|app\.monetizze\.com\.br|ev\.braip\.com)/.test(dominioDe(u))
const NAO = /^(ads|marketplace|groups|watch|share|reel|reels|events|gaming|l\.php|login|help|policies|stories|p|explore|tv|story\.php|photo|photo\.php|permalink\.php|hashtag|search)$/i
/** Uma página do Facebook, do Instagram ou do TikTok, escrita como for: endereço, @nome ou ligação da biblioteca. Devolve o número ou o nome curto. */
export function perfilDe(t: string): string {
  const s = t.trim(), a = /^@([\w.]{2,60})$/.exec(s); if (a) return a[1]
  if (!/^(https?:\/\/)?([\w-]+\.)?(facebook|fb|instagram|tiktok)\.com\//i.test(s)) return ""
  let x: URL; try { x = new URL(/^https?:/i.test(s) ? s : `https://${s}`) } catch { return "" }
  const n = x.searchParams.get("view_all_page_id") ?? (/^\/profile\.php/.test(x.pathname) ? x.searchParams.get("id") : null); if (n && /^\d{5,25}$/.test(n)) return n
  const c = decodeURIComponent(x.pathname).split("/").filter(Boolean); if (/^(pages|people|p)$/i.test(c[0] ?? "") && /facebook|fb/.test(x.hostname)) { const m = /(\d{8,25})$/.exec(c.at(-1) ?? ""); return m ? m[1] : (c[1] ?? "").replace(/-/g, " ") }
  if (!c[0] || NAO.test(c[0])) return ""; const u = c[0].replace(/^@/, ""), f = /-(\d{10,25})$/.exec(u); return f ? f[1] : /^[\p{L}\w.-]{2,80}$/u.test(u) ? u : ""
}
/** O que a pessoa escreveu na pesquisa: uma ligação inteira, um site, ou palavras. */
const junta = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""), CASAS_NOME = new Map(PLATAFORMAS.flatMap((p) => [[p.id, p.id], [junta(p.nome), p.id], ...(p.id === "digistore24" ? [["digistore", p.id]] : [])] as [string, string][])), SITES_NOME = new Map(SITES[0].itens.map(([d, n]) => [junta(n), d]))
export function lerPedido(t: string): { link?: string; dominio?: string; q?: string; perfil?: string; plataforma?: string } {
  const s = t.trim(); if (!s) return {}
  // Quem escreve "digistore" ou "lovable" quer as ofertas que lá vivem, não anúncios com essa palavra escrita.
  const casa = CASAS_NOME.get(junta(s)), sitio = SITES_NOME.get(junta(s)); if (casa) return { plataforma: casa }; if (sitio) return { dominio: sitio }
  const pf = perfilDe(s); if (pf) return { perfil: pf }
  if (/\s/.test(s) || !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#:].*)?$/i.test(s)) return { q: s }
  const d = dominioDe(s), resto = s.replace(/^https?:\/\//i, "").replace(/^[^/?#]+/, "").replace(/^\/$/, "")
  return resto || /^https?:/i.test(s) ? { link: s.slice(0, 400) } : { dominio: d }
}
