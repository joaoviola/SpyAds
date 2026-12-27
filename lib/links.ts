import "server-only"
import http from "node:http"
import https from "node:https"
import { lookup } from "node:dns"
import { isIP } from "node:net"
import { Aviso } from "./aviso"
import { PLATAFORMAS, dominioDe } from "./classificar"
import { ALUGADAS } from "./oferta"

/** Redes internas, reservadas e de metadados: nunca se visitam. */
export function publico(ip: string): boolean {
  const v = ip.toLowerCase().replace(/^::ffff:(?=\d+\.)/, "")
  if (isIP(v) === 4) { const [a, b, c] = v.split(".").map(Number); return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113)) }
  // Em IPv6 só a zona pública 2000::/3, sem túneis que escondem um IPv4 nem documentação.
  return isIP(v) === 6 && /^[23]/.test(v) && !/^(2002:|2001:(0{0,4}:|db8:|0?0?[12][0-9a-f]:))/.test(v)
}
// O endereço que se confirma é o mesmo a que se liga: não há segunda pergunta ao DNS pelo meio.
const seguro: any = (h: string, o: any, cb: any) => lookup(h, { all: true, family: o?.family ?? 0 }, (e, l) => { if (e) return cb(e); const as = l as { address: string; family: number }[]; if (!as.length || as.some((x) => !publico(x.address))) return cb(new Error("endereço interno")); if (o?.all) cb(null, as); else cb(null, as[0].address, as[0].family) })
export interface Volta { estado: number; local: string; html: string; servidor: string; url: string }
export interface Bruto { estado: number; local: string; corpo: Buffer; tipo: string; servidor: string; cheio: boolean }
/** Como um telemóvel normal, vindo do anúncio: é assim que a maior parte dos clientes chega. */
const TELEMOVEL = { ua: "Mozilla/5.0 (Linux; Android 15; SM-A556B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36", cabecalhos: { Referer: "https://l.facebook.com/" } }
export async function abrirPagina(u: string, max = 600_000, tel = false): Promise<Volta> { const r = await abrirBruto(u, { max, ...(tel ? TELEMOVEL : {}) }); return { estado: r.estado, local: r.local, html: r.corpo.toString("utf8"), servidor: r.servidor, url: u } }
/** A única porta para a internet de endereços que vêm de fora. */
export function abrirBruto(u: string, o: { max?: number; ua?: string; aceita?: string; metodo?: string; corpo?: string; cabecalhos?: Record<string, string> } = {}): Promise<Bruto> {
  const max = o.max ?? 600_000
  return new Promise((ok, no) => {
    let x: URL; try { x = new URL(u) } catch { return no(new Aviso("Ligação inválida.")) }
    const h = x.hostname.replace(/^\[|\]$/g, "")
    if (!/^https?:$/.test(x.protocol) || (x.port && !["80", "443"].includes(x.port)) || x.username || x.password || (isIP(h) && !publico(h)) || (!isIP(h) && !h.includes(".")) || /\.(local|internal|localhost|home|lan)$/i.test(h)) return no(new Aviso("Essa ligação não pode ser visitada."))
    const r = (x.protocol === "https:" ? https : http).request(x, { method: o.metodo ?? "GET", lookup: seguro, timeout: 10_000, agent: false, headers: { ...o.cabecalhos, "User-Agent": o.ua ?? "Mozilla/5.0 (compatible; Farejo/1.0)", Accept: o.aceita ?? "text/html,application/json;q=0.9,*/*;q=0.5", "Accept-Language": "pt,en;q=0.7", "Accept-Encoding": "identity" } }, (s) => {
      const b: Buffer[] = []; let n = 0, fim = false; const acaba = () => { if (fim) return; fim = true; clearTimeout(t); ok({ estado: s.statusCode ?? 0, local: String(s.headers.location ?? ""), corpo: Buffer.concat(b), tipo: String(s.headers["content-type"] ?? ""), cheio: n > max, servidor: `${s.headers.server ?? ""} ${s.headers["x-powered-by"] ?? ""} ${s.headers["x-shopify-stage"] || s.headers["x-shopid"] ? "shopify" : ""}` }) }
      s.on("data", (d) => { b.push(d); n += d.length; if (n > max) { acaba(); s.destroy() } }); s.on("end", acaba); s.on("close", acaba); s.on("error", acaba)
    })
    const t = setTimeout(() => r.destroy(new Error("tempo")), 15_000)
    r.on("timeout", () => r.destroy(new Error("tempo"))); r.on("error", () => { clearTimeout(t); no(new Aviso("A página não abriu, ou o endereço não é público.", 502)) }); if (o.corpo) r.write(o.corpo); r.end()
  })
}
const RASTREIO = /(^|\.)(voluum|voluumtrk\d*|redtrack|binom|keitaro|bemob|bemobtrk|clickmagick|clkmg|clickflare|thrivetracker|trackdesk|landingtrack|rdtk|funnelflux|maxconv|kowboykit|cloakit|trafficarmor|hoax|justcloakit|adspect|palladium|im-?klo|cloaking)\b/i
const CURTOS = /^(bit\.ly|tinyurl\.com|cutt\.ly|t\.co|rebrand\.ly|is\.gd|shorturl\.at|encurtador\.com\.br|tiny\.cc|ow\.ly|bl\.ink|goo\.su|lnkd\.in)$/i
const uns = (h: string, r: RegExp) => [...new Set([...h.matchAll(r)].map((m) => m[1]).filter(Boolean))].slice(0, 8)
export function lerPagina(h: string, u: string, servidor = "") {
  const d = dominioDe(u), tem = (r: RegExp) => r.test(h) || r.test(servidor)
  const T: [string, boolean][] = [["Shopify", tem(/cdn\.shopify\.com|shopify/i)], ["WooCommerce", tem(/woocommerce/i)], ["WordPress", tem(/wp-content|wp-includes/i)], ["Elementor", tem(/elementor/i)], ["Lovable", d.endsWith("lovable.app") || tem(/lovable-uploads|gptengineer/i)], ["Vercel", d.endsWith("vercel.app") || /vercel/i.test(servidor)], ["Next.js", tem(/__NEXT_DATA__|\/_next\/static/)], ["Netlify", d.endsWith("netlify.app") || /netlify/i.test(servidor)], ["Wix", tem(/static\.wixstatic\.com/i)], ["Webflow", tem(/data-wf-page|webflow\.js/i)], ["Framer", tem(/framerusercontent/i)], ["GreatPages", tem(/greatpages/i)], ["Atomicat", tem(/atomicat/i)], ["ClickFunnels", tem(/clickfunnels/i)], ["Systeme", tem(/systeme\.io/i)], ["InLead", tem(/inlead/i)], ["Typeform", tem(/typeform\.com/i)], ["Cloudflare", /cloudflare/i.test(servidor)]]
  const P: [string, RegExp][] = [["Hotmart", /pay\.hotmart\.com|hotmart\.com\/product/i], ["Kiwify", /(pay|checkout)\.kiwify\.com/i], ["Eduzz", /(sun|chk)\.eduzz\.com/i], ["Monetizze", /monetizze\.com\.br/i], ["Braip", /ev\.braip\.com/i], ["Ticto", /(checkout|payment)\.ticto/i], ["Cakto", /pay\.cakto/i], ["Kirvano", /pay\.kirvano/i], ["PerfectPay", /go\.perfectpay/i], ["Yampi", /yampi\.com/i], ["CartPanda", /cartpanda/i], ["ClickBank", /clickbank\.net/i], ["Gumroad", /gumroad\.com/i], ["Stripe", /(buy|checkout|js)\.stripe\.com/i], ["PayPal", /paypal\.com/i], ["Mercado Pago", /mercadopago/i], ["WhatsApp", /wa\.me\/|api\.whatsapp\.com/i], ["Pagamento na entrega", /pagamento na entrega|cash on delivery|contra ?reembolso|pago contra entrega/i]]
  const limpo = h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ")
  const dentro = [...new Set([...h.matchAll(/href=["']([^"'#]{1,400})/gi)].flatMap((m) => { try { const x = new URL(m[1].replace(/&amp;/g, "&"), u); x.hash = ""; return dominioDe(x.href) === d && /^https?:$/.test(x.protocol) && !/\.(css|js|png|jpe?g|webp|svg|ico|pdf|zip|mp4|woff2?|xml|json)$/i.test(x.pathname) && x.pathname !== new URL(u).pathname ? [x.href] : [] } catch { return [] } }))].slice(0, 40)
  // Endereços das casas de pagamento e de quiz que aparecem no código, mesmo dentro de um botão feito por programa.
  const casas = PLATAFORMAS.filter((p) => p.dominios.some((c) => new RegExp(`(?:https?:)?//(?:[a-z0-9-]+\\.)*${c.replace(/\./g, "\\.")}(?=[/"'?\\\\]|$)`, "i").test(h))).map((p) => p.id)
  return {
    casas, dentro, titulo: (/<title[^>]*>([^<]{1,300})/i.exec(h)?.[1] ?? "").trim(), tecnologia: T.filter((x) => x[1]).map((x) => x[0]), pagamento: P.filter((x) => x[1].test(h)).map((x) => x[0]),
    pixels: [...uns(h, /fbq\(\s*['"]init['"]\s*,\s*['"](\d{8,20})/g).map((x) => `Meta ${x}`), ...uns(h, /ttq\.load\(\s*['"]([A-Z0-9]{10,30})/g).map((x) => `TikTok ${x}`), ...uns(h, /\b(GTM-[A-Z0-9]{4,10})\b/g), ...uns(h, /['"=](G-[A-Z0-9]{8,12})\b/g), ...uns(h, /['"=](AW-\d{8,12})\b/g)],
    precos: uns(limpo, /((?:R\$|US\$|\$|€|£|Kz|MT|AOA)\s?\d[\d.,]{0,12}|\d[\d.,]{1,12}\s?(?:Kz|MT|€|AOA|MZN))/gi).slice(0, 6), palavras: limpo.split(" ").length,
    saidas: [...new Set([...h.matchAll(/href=["'](https?:\/\/[^"'#]{4,500})/gi)].map((m) => m[1].replace(/&amp;/g, "&")).filter((l) => dominioDe(l) !== d))].filter((l) => !/(fonts\.|gstatic|googleapis|schema\.org|w3\.org|cdn\.)/.test(l)).slice(0, 25),
  }
}
export type Inspecao = Awaited<ReturnType<typeof inspecionar>>
/** Segue a ligação do anúncio até ao fim e diz por onde passou. Com tel, chega como um cliente no telemóvel. */
export async function inspecionar(u: string, tel = false) {
  const passos: { url: string; estado: number; como: string }[] = [], sinais: string[] = []; let atual = u, ultima: Volta | null = null, como = "ligação do anúncio"; const vistos = new Set<string>()
  for (let i = 0; i < 10; i++) {
    if (vistos.has(atual)) { sinais.push("A ligação anda às voltas (loop): volta a uma página por onde já passou."); break } vistos.add(atual)
    const v = await abrirPagina(atual, 900_000, tel).catch((e) => { if (!i) throw e; sinais.push("Um dos passos não abriu."); return null }); if (!v) break
    passos.push({ url: atual, estado: v.estado, como }); ultima = v
    if (RASTREIO.test(dominioDe(atual))) sinais.push(`Passa por uma ferramenta de rastreio ou de desvio (${dominioDe(atual)}).`)
    if (CURTOS.test(dominioDe(atual))) sinais.push("Usa um encurtador, que esconde o destino.")
    const meta = /<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["']?\s*\d+\s*;\s*url=([^"'>\s]+)/i.exec(v.html)?.[1], js = v.html.length < 6000 ? /(?:window\.|document\.|top\.)?location(?:\.href)?\s*(?:=|\.replace\(|\.assign\()\s*["'](https?:\/\/[^"']+)/.exec(v.html)?.[1] : ""
    const p = v.estado >= 300 && v.estado < 400 && v.local ? [v.local, "desvio do servidor"] : meta ? [meta.replace(/&amp;/g, "&"), "desvio na página"] : js ? [js, "desvio por código"] : null
    if (!p) break
    try { atual = new URL(p[0], atual).toString(); como = p[1] } catch { break }
  }
  const fim = passos.at(-1)!, pag = lerPagina(ultima!.html, fim.url, ultima!.servidor), a = dominioDe(u), b = dominioDe(fim.url)
  if (a !== b && !b.endsWith("." + a) && !a.endsWith("." + b)) sinais.push(`O anúncio mostra ${a} mas acaba em ${b}.`)
  if ([401, 403, 429, 503].includes(fim.estado)) sinais.push("A página recusou a visita do servidor. Abra-a no seu navegador para ver o que uma pessoa vê.")
  else if (pag.palavras < 40) sinais.push("A página mostrou muito pouco texto. Ou se monta no navegador, ou mostra outra coisa às pessoas.")
  if (/\b(cloak|adspect|trafficarmor|keitaro|_lp_visitor|binom)\b/i.test(ultima!.html)) sinais.push("O código tem marcas de uma ferramenta que mostra páginas diferentes a pessoas diferentes.")
  return { inicio: u, fim: fim.url, dominio: b, estado: fim.estado, passos, sinais: [...new Set(sinais)], ...pag }
}
/** Sem as marcas de campanha, para se ver que dois anúncios levam ao mesmo sítio. */
export function semMarcas(u: string) { try { const x = new URL(u); for (const k of [...x.searchParams.keys()]) if (/^(utm_|fb|gclid|ttclid|ad|campaign|placement|src$|sck$|xcod$|ref$)/i.test(k)) x.searchParams.delete(k); x.hash = ""; return x.toString().replace(/\/(?=\?|$)/, "") } catch { return u } }
export async function guardada(u: string, novo = false, tel = false): Promise<Inspecao> {
  const { q } = await import("./db"), k = tel ? `tel:${u}` : u; if (!novo) { const c = (await q("select dados from inspecoes where url = $1 and em > now() - interval '3 days'", [k]))[0]; if (c) return c.dados }
  const r = await inspecionar(u, tel); await q("insert into inspecoes (url, dados) values ($1, $2) on conflict (url) do update set dados = excluded.dados, em = now()", [k, JSON.stringify(r).replace(/\\u0000/g, "")]); return r
}
const SOCIAIS = /(^|\.)(facebook|instagram|tiktok|youtube|youtu|twitter|x|linkedin|pinterest|threads|google|apple|whatsapp\.com\/legal)\.(com|be|net)$/
const PAGA = /(checkout|pay\.|\/pay|carrinho|cart|comprar|buy|order|encomend|hotmart|kiwify|eduzz|monetizze|braip|ticto|cakto|kirvano|perfectpay|stripe|paypal|clickbank|gumroad)/i
const FALA = /(wa\.me|whatsapp\.com|t\.me|m\.me)/i, LOJAS = /(play\.google|apps\.apple)/i, EXTRA = /(upsell|downsell|\/oto|oferta-especial|order-?bump|especial)/i, FIMF = /(obrigad|thank|gracias|sucesso|success|confirm)/i, QUIZ = /(quiz|inlead|typeform|avaliac|diagnostic)/i
export type Tipo = "conversa" | "app" | "extra" | "fim" | "quiz" | "pagamento" | "venda" | "pagina"
export const TIPOS: Record<Tipo, string> = { conversa: "Conversa", app: "Loja de aplicativos", extra: "Oferta extra", fim: "Página de obrigado", quiz: "Quiz", pagamento: "Pagamento", venda: "Página de venda", pagina: "Outra página" }
export function tipoDe(u: string, p?: { precos: string[]; pagamento: string[] }): Tipo { return FALA.test(u) ? "conversa" : LOJAS.test(u) ? "app" : EXTRA.test(u) ? "extra" : FIMF.test(u) ? "fim" : QUIZ.test(u) ? "quiz" : PAGA.test(u) ? "pagamento" : p && (p.precos.length || p.pagamento.length) ? "venda" : "pagina" }
export interface Passo { url: string; dominio: string; titulo: string; estado: number; tipo: Tipo; precos: string[]; nivel: number; casas?: string[] }
export interface Destino { fim: string; dominio: string; titulo: string; estado: number; tipo: Tipo; versoes: string[]; entradas: string[]; passos: Inspecao["passos"]; sinais: string[]; tecnologia: string[]; pagamento: string[]; precos: string[]; pixels: string[]; funil: Passo[]; mapa: string[]; disfarce: { url: string; titulo: string } | null; verificado?: boolean; casas?: string[]; erro?: string }
/** A página que se mostra a quem verifica e a que se mostra aos clientes são a mesma? */
export const diferentes = (a: Inspecao, b: Inspecao) => dominioDe(a.fim) !== dominioDe(b.fim) || (semMarcas(a.fim) !== semMarcas(b.fim) && a.titulo !== b.titulo) || (a.titulo !== b.titulo && Math.abs(a.palavras - b.palavras) > Math.max(80, b.palavras * 0.5))
/** Páginas que o próprio site publica no mapa para os motores de busca. */
async function mapaDe(u: string): Promise<string[]> {
  const o = new URL(u).origin, le = async (x: string) => { const v = await abrirPagina(x, 700_000).catch(() => null); return v?.estado === 200 && /<(urlset|sitemapindex)/i.test(v.html) ? [...v.html.matchAll(/<loc>\s*([^<\s]+)/gi)].map((m) => m[1].replace(/&amp;/g, "&")) : [] }
  let l = await le(`${o}/sitemap.xml`); const outro = l.find((x) => /\.xml(\?|$)/.test(x)); if (outro && dominioDe(outro) === dominioDe(o)) l = [...l.filter((x) => !/\.xml(\?|$)/.test(x)), ...(await le(outro))]
  return [...new Set(l.filter((x) => dominioDe(x) === dominioDe(o) && semMarcas(x) !== semMarcas(u)))].slice(0, 40)
}
/** O funil a partir da página da oferta: os botões de compra, as conversas, os quizzes e as ofertas extra, até dois passos. */
async function funilDe(ini: Inspecao, max = 8): Promise<Passo[]> {
  const feitos = new Set([semMarcas(ini.fim)]), r: Passo[] = [], peso = (u: string) => ["pagamento", "extra", "quiz", "conversa", "app", "fim"].indexOf(tipoDe(u)), escolhe = (x: Inspecao) => [...x.saidas.filter((s) => peso(s) >= 0 || !SOCIAIS.test(dominioDe(s))), ...(x.dentro ?? []).filter((s) => peso(s) >= 0)].sort((a, b) => ((peso(a) + 9) % 9) - ((peso(b) + 9) % 9)).slice(0, 6)
  let fila = escolhe(ini); for (let n = 1; n <= 2 && fila.length; n++) {
    const vez = fila.filter((u) => { const k = semMarcas(u); if (feitos.has(k)) return false; feitos.add(k); return true }).slice(0, max - r.length); fila = []
    await Promise.all(vez.map(async (u) => { try { if (FALA.test(u)) { r.push({ url: u, dominio: dominioDe(u), titulo: "", estado: 200, tipo: "conversa", precos: [], nivel: n }); return } const p = await guardada(u, false, true), k = semMarcas(p.fim); if (k !== semMarcas(u) && feitos.has(k)) return; feitos.add(k); r.push({ url: p.fim, dominio: p.dominio, titulo: p.titulo, estado: p.estado, tipo: tipoDe(p.fim, p), precos: p.precos.slice(0, 3), nivel: n, casas: p.casas ?? [] }); if (n < 2) fila.push(...escolhe(p)) } catch { r.push({ url: u, dominio: dominioDe(u), titulo: "", estado: 0, tipo: tipoDe(u), precos: [], nivel: n }) } }))
  }
  const ordem: Tipo[] = ["quiz", "venda", "pagina", "conversa", "app", "pagamento", "extra", "fim"]; return r.sort((a, b) => a.nivel - b.nivel || ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo))
}
/** O caminho inteiro de um anúncio: as ligações de todas as versões, a página oficial de cada uma e o funil que vem depois. */
export async function percurso(versoes: { id: string; links: string[]; link: string; dominio: string }[], fundo = true) {
  const por = new Map<string, { u: string; ids: Set<string> }>(); const sem: string[] = []
  for (const v of versoes) { const u = v.link || v.links[0] || (v.dominio ? `https://${v.dominio}/` : ""); if (!u) { sem.push(v.id); continue } const k = semMarcas(u), x = por.get(k) ?? { u, ids: new Set<string>() }; x.ids.add(v.id); por.set(k, x) }
  const todas = [...por.values()], lista = todas.slice(0, 12), destinos = new Map<string, Destino>(), lidas = new Map<string, Inspecao>()
  for (let i = 0; i < lista.length; i += 4) await Promise.all(lista.slice(i, i + 4).map(async (x) => {
    try {
      const [t, b] = await Promise.allSettled([guardada(x.u, false, true), guardada(x.u)]); if (t.status === "rejected" && b.status === "rejected") throw t.reason
      const robo = b.status === "fulfilled" ? b.value : null, cliente = t.status === "fulfilled" ? t.value : robo!, r = cliente.estado >= 400 && robo && robo.estado < 400 ? robo : cliente, k = semMarcas(r.fim), outra = robo && r === cliente && robo.estado < 400 && diferentes(robo, r) ? { url: robo.fim, titulo: robo.titulo } : null
      const d: Destino = destinos.get(k) ?? { fim: r.fim, dominio: r.dominio, titulo: r.titulo, estado: r.estado, tipo: tipoDe(r.fim, r), versoes: [], entradas: [], passos: r.passos, sinais: r.sinais, tecnologia: r.tecnologia, pagamento: r.pagamento, precos: r.precos, pixels: r.pixels, funil: [], mapa: [], disfarce: outra, verificado: !!robo && t.status === "fulfilled" && robo.estado < 400 && t.value.estado < 400, casas: r.casas ?? [] }
      d.versoes.push(...x.ids); d.entradas.push(x.u); destinos.set(k, d); lidas.set(k, r)
    } catch (e) { destinos.set(semMarcas(x.u), { fim: x.u, dominio: dominioDe(x.u), titulo: "", estado: 0, tipo: "pagina", versoes: [...x.ids], entradas: [x.u], passos: [], sinais: [], tecnologia: [], pagamento: [], precos: [], pixels: [], funil: [], mapa: [], disfarce: null, erro: (e as Error).message }) }
  }))
  const ds = [...destinos.entries()].sort((a, b) => b[1].versoes.length - a[1].versoes.length)
  // Páginas que só se montam no navegador (Lovable, Vercel e parecidas): abre-se a primeira a sério, para ver os botões.
  const p0 = ds[0]; if (fundo && p0 && !p0[1].erro && (lidas.get(p0[0])?.palavras ?? 99) < 40 && tipoDe(p0[1].fim) !== "conversa") try {
    const { lerPaginaViva } = await import("./navegador"), { lida } = await lerPaginaViva(p0[1].fim, true); if (!lida.erro) { const x = lerPagina(lida.html, lida.url || p0[1].fim), r = lidas.get(p0[0])!, junto: Inspecao = { ...r, ...x, fim: lida.url || r.fim, dominio: dominioDe(lida.url || r.fim), titulo: lida.titulo || r.titulo, tecnologia: [...new Set([...r.tecnologia, ...x.tecnologia])], pixels: [...new Set([...r.pixels, ...x.pixels])] }; lidas.set(p0[0], junto); Object.assign(p0[1], { casas: [...new Set([...(r.casas ?? []), ...(x.casas ?? [])])], fim: junto.fim, dominio: junto.dominio, titulo: junto.titulo, pagamento: junto.pagamento, precos: junto.precos, pixels: junto.pixels, tecnologia: junto.tecnologia, tipo: tipoDe(junto.fim, junto), sinais: p0[1].sinais.filter((s) => !/muito pouco texto/.test(s)) }) }
  } catch { /* fica com o que já se sabia */ }
  await Promise.all(ds.slice(0, 3).filter(([, d]) => !d.erro).map(async ([k, d]) => { const [f, m] = await Promise.all([funilDe(lidas.get(k)!).catch(() => []), !fundo || ALUGADAS.test(d.dominio) ? [] : mapaDe(d.fim).catch(() => [])]); d.funil = f; d.mapa = m.filter((x) => !f.some((y) => semMarcas(y.url) === semMarcas(x))) }))
  for (const [, d] of ds) if (d.disfarce) d.sinais = [...new Set(["Esta ligação mostra uma página a quem verifica e outra aos clientes. A oficial é a que os clientes veem.", ...d.sinais])]
  const l = ds.map((x) => x[1]); return { versoes: versoes.length, ligacoes: todas.length, vistas: lista.length, semLigacao: sem, mesmo: l.length === 1 && !l[0].erro && !sem.length, destinos: l }
}
/** Lojas Shopify publicam a lista de produtos numa morada aberta. */
export async function raioX(u: string) {
  const o = new URL(u).origin, ler = async (c: string) => { try { const v = await abrirPagina(o + c, 3_000_000); return v.estado === 200 ? JSON.parse(v.html) : null } catch { return null } }
  const j = await ler("/products.json?limit=250"); if (!j?.products) throw new Aviso("Esta página não é uma loja Shopify com a lista de produtos aberta.", 404)
  const ps = (j.products as any[]).map((p) => ({ nome: String(p.title ?? "").slice(0, 200), url: `${o}/products/${encodeURIComponent(p.handle ?? "")}`, preco: Number(p.variants?.[0]?.price) || 0, antes: Number(p.variants?.[0]?.compare_at_price) || 0, criado: String(p.published_at ?? p.created_at ?? "").slice(0, 10), tipo: String(p.product_type ?? "").slice(0, 80) }))
  const v = await abrirPagina(o + "/collections/all?sort_by=best-selling", 1_500_000).catch(() => null), ordem = v?.estado === 200 ? [...new Set([...v.html.matchAll(/\/products\/([a-z0-9%_-]+)/gi)].map((m) => m[1]))] : []
  const mais = ordem.map((h) => ps.find((p) => p.url.endsWith("/" + h))).filter(Boolean).slice(0, 12) as typeof ps, precos = ps.map((p) => p.preco).filter(Boolean).sort((a, b) => a - b)
  return { loja: dominioDe(o), quantos: ps.length, mais250: ps.length === 250, maisVendidos: mais, novos: [...ps].sort((a, b) => b.criado.localeCompare(a.criado)).slice(0, 12), preco: precos.length ? { min: precos[0], meio: precos[precos.length >> 1], max: precos.at(-1)! } : null, novos30: ps.filter((p) => Date.now() - Date.parse(p.criado) < 30 * 86400_000).length }
}
