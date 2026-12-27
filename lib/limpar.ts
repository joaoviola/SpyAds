import { Parser } from "htmlparser2"
import * as csstree from "css-tree"
// Tudo o que vem de uma página de outros, da extensão ou do próprio editor passa por aqui antes de se guardar. Lista do que entra; o resto cai.
const TAGS = new Set("a abbr address article aside b blockquote br button caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure font footer h1 h2 h3 h4 h5 h6 header hr i img input ins kbd label legend li main mark menu nav ol optgroup option p picture pre q s samp section select small span strike strong sub summary sup table tbody td textarea tfoot th thead time tr u ul var wbr fieldset svg g path circle rect line polyline polygon ellipse defs lineargradient radialgradient stop clippath mask symbol use text tspan pattern".split(" "))
const FORA = new Set("script style noscript template iframe object embed link meta base head title foreignobject animate set audio video".split(" ")), VAZIAS = new Set("br hr img input col wbr".split(" ")), CAIXA: Record<string, string> = { lineargradient: "linearGradient", radialgradient: "radialGradient", clippath: "clipPath" }
const ATTR = new Set("class id title alt width height lang dir role type value placeholder for colspan rowspan align valign bgcolor color size open checked disabled selected start datetime viewbox d cx cy r rx ry x y x1 x2 y1 y2 points fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit fill-rule clip-rule opacity fill-opacity stroke-opacity transform offset stop-color stop-opacity gradientunits gradienttransform patternunits preserveaspectratio clip-path mask text-anchor font-size font-family font-weight dx dy fx fy spreadmethod clippathunits maskunits patterntransform tabindex".split(" "))
const SVGA: Record<string, string> = { viewbox: "viewBox", gradientunits: "gradientUnits", gradienttransform: "gradientTransform", patternunits: "patternUnits", preserveaspectratio: "preserveAspectRatio", spreadmethod: "spreadMethod", clippathunits: "clipPathUnits", maskunits: "maskUnits", patterntransform: "patternTransform" }
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
export const MEU = /^\/api\/ficheiro\?id=[\w-]{16}$/
/** Recebe um endereço de imagem ou letra e devolve o nosso, ou vazio para o tirar. */
export type Trocar = (u: string, tipo: "imagem" | "letra") => string
const soMeus: Trocar = (u) => (MEU.test(u) ? u : "")

function semPerigo(ast: csstree.CssNode, troca: Trocar) {
  csstree.walk(ast, { enter(n: any, item: any, lista: any) {
    if (n.type === "Atrule" && /^(import|charset|namespace|document|-moz-document)$/i.test(n.name)) lista?.remove(item)
    else if (n.type === "Declaration" && /^(behavior|-moz-binding|-ms-behavior)$/i.test(n.property)) lista?.remove(item)
    else if (n.type === "Raw" && /url\s*\(|expression\s*\(|<\/|javascript:|@import|\\/i.test(n.value)) n.value = "none"
    else if (n.type === "Function" && /^(expression|image-set|-webkit-image-set|src|image|cross-fade|-webkit-cross-fade|element)$/i.test(n.name) && !/^image$/i.test(n.name)) { n.name = "var"; n.children = new csstree.List().fromArray([{ type: "Identifier", name: "--fj-nada" }]) as any }
  } })
  csstree.walk(ast, { visit: "Url", enter(this: any, n: any) { const v = String(n.value); if (/^#[\w-]+$/.test(v)) return; const letra = this.atrule?.name?.toLowerCase() === "font-face"; n.value = troca(v, letra ? "letra" : "imagem") || "data:," } })
  return csstree.generate(ast).replace(/<(?=[/!])/g, "\\3c ").replace(/-->/g, "--\\3e ")
}
export function limparCss(css: string, troca: Trocar = soMeus): string { try { return semPerigo(csstree.parse(css, { onParseError() {}, parseValue: true, parseCustomProperty: true }), troca) } catch { return "" } }
const limparEstilo = (s: string, troca: Trocar) => { try { return semPerigo(csstree.parse(s, { context: "declarationList", onParseError() {}, parseCustomProperty: true }), troca) } catch { return "" } }
export const destinoBom = (u: string) => { const s = u.trim(); if (/^#[\w-]*$/.test(s)) return s; try { const x = new URL(s); return /^(https?|mailto|tel):$/.test(x.protocol) ? x.toString().slice(0, 1500) : "" } catch { return "" } }
/** novo: página acabada de capturar. As ligações da outra pessoa ficam apontadas de lado e os botões deixam de lhe mandar clientes. */
export function limparHtml(html: string, o: { troca?: Trocar; novo?: boolean } = {}): string {
  const troca = o.troca ?? soMeus, pilha: string[] = []; let sai = "", salta = 0, n = 0
  const p = new Parser({
    onopentag(nome, at) {
      const t = nome.toLowerCase(); if (salta) { if (!VAZIAS.has(t)) salta++; return } if (FORA.has(t)) { salta = 1; return } if (++n > 12_000) return void pilha.push("")
      if (t === "input" && /^(password|hidden|file|image)$/i.test(at.type ?? "")) return
      const real = TAGS.has(t) ? CAIXA[t] ?? t : t === "form" || /-/.test(t) ? "div" : ""; if (!real) { if (!VAZIAS.has(t)) pilha.push(""); return }
      let a = ""
      for (const [k0, v0] of Object.entries(at)) {
        const k = k0.toLowerCase(), v = String(v0); let r: string | null = null, kk = k
        if (k === "style") r = limparEstilo(v, troca)
        else if (k === "src") r = t === "img" ? troca(v, "imagem") : null
        else if (k === "href" || k === "xlink:href") { if (t === "use") r = /^#[\w-]+$/.test(v) ? v : null; else if (t === "a") { const d = destinoBom(v); if (o.novo && !/^#/.test(d)) { r = "#"; if (d) a += ` data-fj-era="${esc(d)}"` } else r = d || "#" } }
        else if (k === "target") r = "_blank"
        else if (k === "data-fj-era") r = o.novo ? null : destinoBom(v)
        else if (/^data-fj-(video|nome)$/.test(k)) r = v.slice(0, 200)
        else if (k.startsWith("aria-")) r = v.slice(0, 300)
        else if (ATTR.has(k)) { kk = SVGA[k] ?? k; r = /url\s*\(/i.test(v) && !/^url\(["']?#[\w-]+["']?\)$/.test(v) ? null : v.slice(0, k === "d" || k === "points" ? 60_000 : 2000) }
        if (r !== null) a += ` ${kk}="${esc(r)}"`
      }
      if (t === "a" && at.target) a += ' rel="noopener"'
      sai += `<${real}${a}>`; if (!VAZIAS.has(t)) pilha.push(real)
    },
    ontext(x) { if (!salta) sai += esc(x) },
    onclosetag(nome) { const t = nome.toLowerCase(); if (VAZIAS.has(t)) return; if (salta) { salta--; return } const r = pilha.pop(); if (r) sai += `</${r}>` },
  }, { decodeEntities: true, lowerCaseTags: true, lowerCaseAttributeNames: true })
  p.write(html.slice(0, 5_000_000)); p.end(); while (pilha.length) { const r = pilha.pop(); if (r) sai += `</${r}>` }
  return sai
}
