export const CATEGORIAS = { fisico: "Produtos físicos", dropshipping: "Dropshipping", digital: "Produtos digitais", app: "Aplicativos", microsaas: "Micro-SaaS", jogo: "Jogos", servico: "Serviços", outro: "Outros" } as const
export type Categoria = keyof typeof CATEGORIAS
export const SITES: { grupo: string; itens: [string, string][] }[] = [
  { grupo: "Criados com IA e páginas grátis", itens: [["vercel.app", "Vercel"], ["lovable.app", "Lovable"], ["netlify.app", "Netlify"], ["replit.app", "Replit"], ["bolt.host", "Bolt"], ["base44.app", "Base44"], ["framer.website", "Framer"], ["webflow.io", "Webflow"], ["wixsite.com", "Wix"], ["carrd.co", "Carrd"], ["pages.dev", "Cloudflare Pages"], ["github.io", "GitHub Pages"]] },
  { grupo: "Lojas", itens: [["myshopify.com", "Shopify"], ["lojaintegrada.com.br", "Loja Integrada"], ["nuvemshop.com.br", "Nuvemshop"], ["mercadolivre.com.br", "Mercado Livre"], ["shopee.com.br", "Shopee"], ["aliexpress.com", "AliExpress"], ["temu.com", "Temu"], ["amazon.com", "Amazon"], ["etsy.com", "Etsy"]] },
  { grupo: "Produtos digitais", itens: [["hotmart.com", "Hotmart"], ["kiwify.com.br", "Kiwify"], ["eduzz.com", "Eduzz"], ["monetizze.com.br", "Monetizze"], ["braip.com", "Braip"], ["ticto.com.br", "Ticto"], ["cakto.com.br", "Cakto"], ["clickbank.net", "ClickBank"], ["digistore24.com", "Digistore24"], ["gumroad.com", "Gumroad"], ["systeme.io", "Systeme"]] },
  { grupo: "Aplicativos e contacto direto", itens: [["play.google.com", "Google Play"], ["apps.apple.com", "App Store"], ["wa.me", "WhatsApp"], ["api.whatsapp.com", "WhatsApp (API)"], ["t.me", "Telegram"], ["linktr.ee", "Linktree"]] },
]
const fim = (d: string, l: string[]) => l.some((x) => d === x || d.endsWith("." + x))
const DIGITAL = /\b(e-?book|curso|course|masterclass|mentoria|aula|infoproduto|pdf|template|planilha|guia digital|desafio de \d+ dias|webinar|workshop|m[ée]todo|quiz|comunidade)\b/i
const JOGO = /\b(jogo|jogar|game|gamer|play now|jugar|cassino|casino|slots?|puzzle|rpg|apostas?)\b/i
const APP = /\b(app|aplicativo|aplica[çc][ãa]o|baix[ae]r?|descarreg|download|install|instale)\b/i
const FISICO = /(frete|env[ií]o|entrega|shipping|delivery|pagamento na entrega|\bCOD\b|contra ?reembolso|estoque|stock|unidades|tamanhos?|sizes?|shop now|compr(ar|e) agora|encomend|kz\b|akz)/i
const DROP = /(frete gr[áa]tis|free shipping|env[ií]o gratis|\d{2}\s?% ?(off|de desconto)|[úu]ltimas unidades|leve \d,? ?pague|buy \d,? ?get)/i
const SERVICO = /\b(agend[ae]|consulta|or[çc]amento|cl[ií]nica|sal[ãa]o|restaurante|advogad|im[óo]ve(l|is)|book now|marca[çc][ãa]o|seguro|cr[ée]dito|curso presencial|hotel|viag)/i
/** Programa pequeno vendido por assinatura: ou diz-se, ou junta uma assinatura (ou teste grátis) a um endereço de aplicação. */
const SAAS = /\b(micro-?\s?saas|saas|crm|erp|chatbot|software (online|de|para)|sistema (online|de gest[ãa]o|para (gerir|controlar|a sua|o seu))|plataforma (online|de gest[ãa]o|de automa|com ia|para (gerir|criar|automatizar))|ferramenta (online|de ia|com ia|para (gerir|criar|automatizar))|automati[zs](e|a|ar) (o seu|a sua|suas|seus|as|os)|ai (tool|agent|assistant)|all-in-one (tool|platform))(?![\p{L}])/iu
const ASSINA = /(teste gr[áa]tis|dias gr[áa]tis|free trial|try (it )?(for )?free|start (your )?free|sem cart[ãa]o|no credit card|assinatura|plano (mensal|gr[áa]tis|anual)|\/\s?m[êe]s|por m[êe]s|per month|\/mo\b|prueba gratis|al mes)/i
const microsaas = (t: string, d: string) => SAAS.test(t) ? true : ASSINA.test(t) && (/^(app|painel|dashboard|my)\./.test(d) || /\.(app|io|ai|so|dev|tools|software)$/.test(d))
/** Uma primeira arrumação, por palavras e pelo destino. O dono pode mudar à mão. */
export function classificar(a: { texto: string; titulo: string; cta: string; dominio: string; link: string }): Categoria {
  const t = `${a.titulo} ${a.texto} ${a.cta}`, d = a.dominio
  if (microsaas(t, d) && !DIGITAL.test(t) && !JOGO.test(t)) return "microsaas"
  if (fim(d, ["play.google.com", "apps.apple.com", "itunes.apple.com"]) || /^(install|play game|use app|download)/i.test(a.cta)) return JOGO.test(t) || /play game/i.test(a.cta) ? "jogo" : "app"
  if (fim(d, ["hotmart.com", "kiwify.com.br", "kiwify.com", "eduzz.com", "monetizze.com.br", "braip.com", "ticto.com.br", "ticto.app", "cakto.com.br", "clickbank.net", "digistore24.com", "gumroad.com", "systeme.io", "kirvano.com", "perfectpay.com.br"])) return "digital"
  const loja = fim(d, ["myshopify.com"]) || /\/products?\//.test(a.link)
  if ((loja && DROP.test(t)) || (DROP.test(t) && /shop now|compr/i.test(a.cta))) return "dropshipping"
  if (loja) return "fisico"
  if (DIGITAL.test(t)) return "digital"
  if (FISICO.test(t)) return "fisico"
  if (SERVICO.test(t)) return "servico"
  if (JOGO.test(t)) return "jogo"
  if (APP.test(t)) return "app"
  return "outro"
}
export { nivel } from "./classes"
export function dominioDe(u: string) { try { return new URL(/^https?:/i.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, "").toLowerCase() } catch { return "" } }
/** Só guardamos ligações web verdadeiras. */
export function ligacao(u: unknown): string { try { let x = new URL(String(u)); if (/(^|\.)l\.(facebook|instagram)\.com$/.test(x.hostname)) x = new URL(x.searchParams.get("u") ?? ""); if (!/^https?:$/.test(x.protocol)) return ""; x.searchParams.delete("fbclid"); return x.toString().slice(0, 1500) } catch { return "" } }

export const IDIOMAS: Record<string, string> = { pt: "Português", es: "Espanhol", en: "Inglês", fr: "Francês", ar: "Árabe", outro: "Outros" }
/** Pelas palavras pequenas de cada língua. Chega para filtrar; textos muito curtos ficam sem língua. */
export function idiomaDe(t: string): string {
  if (t.trim().length < 12) return ""; if (/[\u0600-\u06ff]{4}/.test(t)) return "ar"; const p = ` ${t.toLowerCase().replace(/[^\p{L}]+/gu, " ")} `, n = (l: string) => l.split(" ").reduce((s, w) => s + p.split(` ${w} `).length - 1, 0)
  const x: [string, number][] = [["pt", n("não você seu sua com para uma mais em do da os ao já é grátis entrega frete agora só")], ["es", n("el los las con para una más en del su tu envío gratis ahora hoy y es")], ["en", n("the and you your with for free now shop get our is this to of")], ["fr", n("le les des avec pour une vous votre et est du gratuit livraison")]]; x.sort((a, b) => b[1] - a[1]); return x[0][1] ? x[0][0] : "outro"
}

interface Plataforma { id: string; nome: string; cor: string; dominios: string[]; grupo: "br" | "gringa" | "quiz" | "drop" }
/** Casas de pagamento e de afiliados. O filtro apanha os anúncios que levam a cada uma. */
export const PLATAFORMAS: Plataforma[] = [
  { id: "shopify", nome: "Shopify", cor: "#5a8e3a", grupo: "drop", dominios: ["myshopify.com", "cdn.shopify.com", "shopifycdn.com"] },
  { id: "nuvemshop", nome: "Nuvemshop", cor: "#0050c3", grupo: "drop", dominios: ["nuvemshop.com.br", "lojavirtualnuvem.com.br", "mitiendanube.com", "tiendanube.com"] },
  { id: "lojaintegrada", nome: "Loja Integrada", cor: "#0f8f86", grupo: "drop", dominios: ["lojaintegrada.com.br", "awsli.com.br"] },
  { id: "youcan", nome: "YouCan", cor: "#c2186b", grupo: "drop", dominios: ["youcan.shop"] },
  { id: "shoplazza", nome: "Shoplazza", cor: "#2f4bd8", grupo: "drop", dominios: ["myshoplaza.com", "myshoplazza.com", "shoplazza.com", "staticdj.net"] },
  { id: "shopline", nome: "Shopline", cor: "#1b6ef3", grupo: "drop", dominios: ["myshopline.com", "shoplineapp.com", "shopline.com"] },
  { id: "shopbase", nome: "ShopBase", cor: "#0b7a75", grupo: "drop", dominios: ["onshopbase.com", "shopbase.com", "thesitebase.net"] },
  { id: "funnelish", nome: "Funnelish", cor: "#e4572e", grupo: "drop", dominios: ["funnelish.com"] },
  { id: "dropi", nome: "Dropi", cor: "#f28c18", grupo: "drop", dominios: ["dropi.co"] },
  { id: "easysell", nome: "EasySell COD", cor: "#3a7d44", grupo: "drop", dominios: ["easysell.app"] },
  { id: "bigcommerce", nome: "BigCommerce", cor: "#34313f", grupo: "drop", dominios: ["mybigcommerce.com", "bigcommerce.com"] },
  { id: "ecwid", nome: "Ecwid", cor: "#0087cd", grupo: "drop", dominios: ["ecwid.com", "company.site"] },
  { id: "aliexpress", nome: "AliExpress", cor: "#d92d0a", grupo: "drop", dominios: ["aliexpress.com", "s.click.aliexpress.com"] },
  { id: "cjdrop", nome: "CJ Dropshipping", cor: "#e36c0a", grupo: "drop", dominios: ["cjdropshipping.com"] },
  { id: "temu", nome: "Temu", cor: "#d9540b", grupo: "drop", dominios: ["temu.com"] },
  { id: "shopee", nome: "Shopee", cor: "#d8432a", grupo: "drop", dominios: ["shopee.com.br", "shope.ee"] },
  { id: "hotmart", nome: "Hotmart", cor: "#f04e23", grupo: "br", dominios: ["hotmart.com"] },
  { id: "kiwify", nome: "Kiwify", cor: "#11a67a", grupo: "br", dominios: ["kiwify.com.br", "kiwify.com"] },
  { id: "eduzz", nome: "Eduzz", cor: "#ffc800", grupo: "br", dominios: ["eduzz.com"] },
  { id: "monetizze", nome: "Monetizze", cor: "#2e7bff", grupo: "br", dominios: ["monetizze.com.br"] },
  { id: "braip", nome: "Braip", cor: "#6a2bd9", grupo: "br", dominios: ["braip.com"] },
  { id: "ticto", nome: "Ticto", cor: "#00b2a9", grupo: "br", dominios: ["ticto.com.br", "ticto.app"] },
  { id: "cakto", nome: "Cakto", cor: "#7b3ff2", grupo: "br", dominios: ["cakto.com.br"] },
  { id: "kirvano", nome: "Kirvano", cor: "#111827", grupo: "br", dominios: ["kirvano.com"] },
  { id: "perfectpay", nome: "PerfectPay", cor: "#1f7a3d", grupo: "br", dominios: ["perfectpay.com.br"] },
  { id: "cartpanda", nome: "CartPanda", cor: "#0b7285", grupo: "drop", dominios: ["cartpanda.com", "mycartpanda.com"] },
  { id: "mercadopago", nome: "Mercado Pago", cor: "#0a7ea4", grupo: "br", dominios: ["mercadopago.com", "mercadopago.com.br"] },
  { id: "appmax", nome: "Appmax", cor: "#5f3dc4", grupo: "br", dominios: ["appmax.com.br"] },
  { id: "yampi", nome: "Yampi", cor: "#7c3aed", grupo: "drop", dominios: ["yampi.com.br", "pay.yampi.com.br"] },
  { id: "clickbank", nome: "ClickBank", cor: "#0a7cff", grupo: "gringa", dominios: ["clickbank.net"] },
  { id: "digistore24", nome: "Digistore24", cor: "#ff6b00", grupo: "gringa", dominios: ["digistore24.com"] },
  { id: "buygoods", nome: "BuyGoods", cor: "#1a9e5a", grupo: "gringa", dominios: ["buygoods.com"] },
  { id: "gumroad", nome: "Gumroad", cor: "#ff90e8", grupo: "gringa", dominios: ["gumroad.com"] },
  { id: "whop", nome: "Whop", cor: "#ff6243", grupo: "gringa", dominios: ["whop.com"] },
  { id: "stripe", nome: "Stripe", cor: "#635bff", grupo: "gringa", dominios: ["buy.stripe.com", "checkout.stripe.com", "js.stripe.com"] },
  { id: "dodo", nome: "Dodo Payments", cor: "#5b7f00", grupo: "gringa", dominios: ["dodopayments.com"] },
  { id: "paddle", nome: "Paddle", cor: "#33363d", grupo: "gringa", dominios: ["paddle.com", "paddle.net"] },
  { id: "lemonsqueezy", nome: "Lemon Squeezy", cor: "#7047eb", grupo: "gringa", dominios: ["lemonsqueezy.com"] },
  { id: "polar", nome: "Polar", cor: "#0062ff", grupo: "gringa", dominios: ["polar.sh"] },
  { id: "creem", nome: "Creem", cor: "#c4512d", grupo: "gringa", dominios: ["creem.io"] },
  { id: "fastspring", nome: "FastSpring", cor: "#1c7c54", grupo: "gringa", dominios: ["fastspring.com", "onfastspring.com"] },
  { id: "paypal", nome: "PayPal", cor: "#003087", grupo: "gringa", dominios: ["paypal.com", "paypal.me"] },
  { id: "thrivecart", nome: "ThriveCart", cor: "#2a9d3f", grupo: "gringa", dominios: ["thrivecart.com"] },
  { id: "samcart", nome: "SamCart", cor: "#1a56db", grupo: "gringa", dominios: ["samcart.com"] },
  { id: "payhip", nome: "Payhip", cor: "#3b6fd4", grupo: "gringa", dominios: ["payhip.com"] },
  { id: "stan", nome: "Stan Store", cor: "#6355ff", grupo: "gringa", dominios: ["stan.store"] },
  { id: "skool", nome: "Skool", cor: "#b8860b", grupo: "gringa", dominios: ["skool.com"] },
  { id: "teachable", nome: "Teachable", cor: "#0f8a7e", grupo: "gringa", dominios: ["teachable.com"] },
  { id: "kajabi", nome: "Kajabi", cor: "#2563eb", grupo: "gringa", dominios: ["kajabi.com", "mykajabi.com"] },
  { id: "tiktokshop", nome: "TikTok Shop", cor: "#121212", grupo: "gringa", dominios: ["shop.tiktok.com"] },
  { id: "systeme", nome: "Systeme.io", cor: "#4353ff", grupo: "gringa", dominios: ["systeme.io"] },
  { id: "clickfunnels", nome: "ClickFunnels", cor: "#1f2a44", grupo: "gringa", dominios: ["clickfunnels.com", "myclickfunnels.com"] },
  { id: "inlead", nome: "InLead", cor: "#6d28d9", grupo: "quiz", dominios: ["inlead.digital", "inlead.cloud"] },
  { id: "caktoquiz", nome: "Cakto Quiz", cor: "#7b3ff2", grupo: "quiz", dominios: ["caktoquiz.com"] },
  { id: "typeform", nome: "Typeform", cor: "#262627", grupo: "quiz", dominios: ["typeform.com"] },
  { id: "interact", nome: "Interact", cor: "#ff5a5f", grupo: "quiz", dominios: ["tryinteract.com", "quiz-lp.com"] },
  { id: "outgrow", nome: "Outgrow", cor: "#00b5b0", grupo: "quiz", dominios: ["outgrow.co", "outgrow.us"] },
  { id: "scoreapp", nome: "ScoreApp", cor: "#5b2be0", grupo: "quiz", dominios: ["scoreapp.com"] },
  { id: "involveme", nome: "involve.me", cor: "#2563eb", grupo: "quiz", dominios: ["involve.me"] },
  { id: "leadquizzes", nome: "LeadQuizzes", cor: "#1fab54", grupo: "quiz", dominios: ["leadquizzes.com"] },
  { id: "heyflow", nome: "Heyflow", cor: "#111827", grupo: "quiz", dominios: ["heyflow.app", "heyflow.id", "heyflow.com"] },
  { id: "jotform", nome: "Jotform", cor: "#ff6100", grupo: "quiz", dominios: ["jotform.com", "jotform.build"] },
  { id: "opinionstage", nome: "Opinion Stage", cor: "#00c2a8", grupo: "quiz", dominios: ["opinionstage.com"] },
  { id: "convertlyio", nome: "Convertlyio", cor: "#4f46e5", grupo: "quiz", dominios: ["convertlyio.com"] },
  { id: "warriorplus", nome: "WarriorPlus", cor: "#2b6cb0", grupo: "gringa", dominios: ["warriorplus.com"] },
  { id: "jvzoo", nome: "JVZoo", cor: "#e53e3e", grupo: "gringa", dominios: ["jvzoo.com"] },
  { id: "awin", nome: "Awin", cor: "#ff6b2c", grupo: "gringa", dominios: ["awin1.com", "awin.com"] },
  { id: "cj", nome: "CJ (Commission Junction)", cor: "#1f6feb", grupo: "gringa", dominios: ["anrdoezrs.net", "dpbolvw.net", "jdoqocy.com", "tkqlhce.com", "cj.com"] },
  { id: "rakuten", nome: "Rakuten Advertising", cor: "#bf0000", grupo: "gringa", dominios: ["linksynergy.com", "rakuten.com"] },
  { id: "admitad", nome: "Admitad", cor: "#ffcc00", grupo: "gringa", dominios: ["admitad.com", "ad.admitad.com", "lenzmx.com", "fuls.io"] },
  { id: "tradedoubler", nome: "Tradedoubler", cor: "#0a2b4e", grupo: "gringa", dominios: ["tradedoubler.com", "tradedoubler.net"] },
  { id: "lomadee", nome: "Lomadee", cor: "#ff5a00", grupo: "br", dominios: ["lomadee.com", "redir.lomadee.com"] },
]

/** Os sites e as casas de pagamento que o texto do anúncio diz, mesmo sem ligação à vista. */
export function mencoes(t: string): { casas: string[]; sitios: string[] } {
  const ds = [...new Set((t.toLowerCase().match(/(?<![\w@.-])(?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,12}(?![\w-])/g) ?? []).map((d) => d.replace(/^www\./, "")))].slice(0, 30), de = (d: string, c: string) => d === c || d.endsWith(`.${c}`), sitios = SITES.flatMap((g) => g.itens.map((x) => x[0]))
  return { casas: PLATAFORMAS.filter((p) => p.dominios.some((c) => ds.some((d) => de(d, c)))).map((p) => p.id), sitios: ds.filter((d) => sitios.some((c) => de(d, c)) || PLATAFORMAS.some((p) => p.dominios.some((c) => de(d, c)))).slice(0, 10) }
}
