import "server-only"
import sharp from "sharp"
import { Aviso } from "./aviso"
import { acaso } from "./cofre"
import { dominioDe } from "./classificar"
import { q } from "./db"
import { limparCss, limparHtml, type Trocar } from "./limpar"
import { abrirBruto, semMarcas } from "./links"
import { fotografar, type Ficheiros, type Lida } from "./navegador"

export interface Atributos { lang: string; raiz: { class: string; style: string; id: string }; corpo: { class: string; style: string; id: string }; capa?: string; imagens: number }
export interface Modelo { id: string; nome: string; origem: string; ad: string | null; marca: string; html: string; css: string; atributos: Atributos; modelado: boolean; mudado: string }
const MAX = 200
/** Bancos, redes sociais, correio e governo não são ofertas para estudar, e uma cópia deles só serviria para enganar. */
const NAO = /(^|\.)(facebook|instagram|tiktok|google|gmail|apple|icloud|microsoft|live|outlook|paypal|stripe|whatsapp|binance|coinbase|netflix|amazon|nubank|itau|bradesco|santander|caixa|bancodobrasil|bfa|bai|bancobai|bic|bancobic|atlantico|millenniumbcp|bci|unitel|multicaixa|emis|metamask|trustwallet)\.(com|com\.br|com\.pt|co\.ao|ao|co\.mz|pt|net|io|gov\.br)$|(^|\.)gov(\.[a-z]{2})?$|\.gov\.[a-z]{2}$/i
export function podeCapturar(u: string) { if (NAO.test(dominioDe(u))) throw new Aviso("Não capturo páginas de bancos, governos, correio ou grandes plataformas. Escolha a página de uma oferta."); return u }
export async function guardarImagem(modelo: string, b: Buffer, original: boolean): Promise<string> {
  let d: Buffer; try { d = await sharp(b, { limitInputPixels: 60_000_000, density: 144 }).rotate().resize(1600, 2400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer() } catch { return "" }
  const id = acaso(12); await q("insert into ficheiros (id, modelo, tipo, original, dados) values ($1, $2, 'image/webp', $3, $4)", [id, modelo, original, d]); return `/api/ficheiro?id=${id}`
}
async function guardarLetra(modelo: string, b: Buffer): Promise<string> { const m = b.subarray(0, 4).toString("latin1"); if (!/^wOF[2F]$/.test(m) || b.length > 400_000) return ""; const id = acaso(12); await q("insert into ficheiros (id, modelo, tipo, original, dados) values ($1, $2, $3, true, $4)", [id, modelo, m === "wOF2" ? "font/woff2" : "font/woff", b]); return `/api/ficheiro?id=${id}` }
/** Página lida -> página nossa: estilos limpos, imagens e letras copiadas para cá, nada a correr e nada a apontar para fora. */
export async function criarModelo(conta: string, l: Lida, o: { nome?: string; ad?: string | null; ficheiros?: Ficheiros }): Promise<{ id: string; avisos: string[] }> {
  if (l.erro === "privada") throw new Aviso("Esta página pede palavra-passe ou cartão. Não capturo páginas de entrada nem de pagamento; escolha a página de venda.")
  if (!l.html || l.html.length < 60) throw new Aviso("A página veio vazia. Abra-a no seu navegador e use Modelar esta página, na extensão.")
  if (l.url) podeCapturar(l.url); if ((await q("select count(*)::int as n from modelos where conta = $1", [conta]))[0].n >= MAX) throw new Aviso(`Já tem ${MAX} páginas. Apague algumas primeiro.`)
  const id = acaso(9), dom = l.url ? dominioDe(l.url) : "", marca = marcaDe(dom, l), avisos: string[] = []
  let css = ""; for (const f of (l.folhas ?? []).slice(0, 60)) { let t = f.css ?? ""; if (!t && f.href) try { const v = await abrirBruto(f.href, { max: 2_000_000, aceita: "text/css,*/*" }); if (v.estado === 200) { t = v.corpo.toString("utf8").replace(/url\(\s*(['"]?)(?!data:|#)([^'")]+)\1\s*\)/g, (_, _q, u) => { try { return `url("${new URL(u.trim(), f.href).href}")` } catch { return "none" } }); if (f.media) t = `@media ${f.media}{${t}}` } } catch { /* uma folha a menos */ } if (css.length + t.length < 3_000_000) css += t + "\n"; else avisos.push("Os estilos eram muitos e cortei os últimos.") }
  // Primeiro juntam-se os endereços; depois copia-se cada um uma só vez.
  const quer = new Map<string, "imagem" | "letra">(), junta: Trocar = (u, t) => { if (/^(https?:|data:image\/)/i.test(u) && quer.size < 160) quer.set(u, t); return u }
  limparHtml(l.html, { novo: true, troca: junta }); limparCss(`x{${[l.raiz?.style, l.corpo?.style].join(";")}}`, junta); limparCss(css, junta)
  await q("insert into modelos (id, conta, nome, origem, ad, marca, html, inicial) values ($1, $2, $3, $4, $5, $6, '', '')", [id, conta, (o.nome || l.titulo || dom).slice(0, 120), (l.url ? semMarcas(l.url) : "").slice(0, 1500), o.ad ?? null, marca.slice(0, 60)])
  try {
    const novo = new Map<string, string>(), fila = [...quer]; let bytes = 0, letras = 0, faltam = 0
    const vai = async ([u, t]: [string, string]) => {
      if (bytes > 40_000_000 || (t === "letra" && letras >= 10)) return
      let b: Buffer | null = null
      if (u.startsWith("data:")) { const m = /^data:image\/(?:png|jpe?g|webp|gif|avif|svg\+xml)(;charset=[\w-]+)?(;base64)?,([\s\S]*)$/i.exec(u); if (m) try { b = m[2] ? Buffer.from(m[3], "base64") : Buffer.from(decodeURIComponent(m[3])) } catch { b = null } }
      else b = o.ficheiros?.get(u)?.corpo ?? (await abrirBruto(u, { max: 8_000_000, aceita: "image/*,font/*,*/*" }).then((v) => (v.estado === 200 && !v.cheio ? v.corpo : null)).catch(() => null))
      if (!b?.length) { faltam++; return } bytes += b.length; const r = t === "letra" ? (letras++, await guardarLetra(id, b)) : await guardarImagem(id, b, true); if (r) novo.set(u, r); else faltam++
    }
    for (let i = 0; i < fila.length; i += 8) await Promise.all(fila.slice(i, i + 8).map(vai))
    if (faltam) avisos.push(`${faltam} ${faltam === 1 ? "imagem ou letra não veio" : "imagens ou letras não vieram"}.`)
    const troca: Trocar = (u) => novo.get(u) ?? "", html = limparHtml(l.html, { novo: true, troca }), folha = limparCss(css, troca), um = (x?: { class: string; style: string; id: string }) => ({ class: String(x?.class ?? "").replace(/["<>]/g, "").slice(0, 2000), id: String(x?.id ?? "").replace(/[^\w-]/g, "").slice(0, 100), style: limparCss(`x{${x?.style ?? ""}}`, troca).replace(/^x\{|\}$/g, "") })
    const at: Atributos = { lang: /^[a-z]{2}(-[A-Z]{2})?$/.test(l.lang) ? l.lang : "pt", raiz: um(l.raiz), corpo: um(l.corpo), imagens: novo.size }
    await q("update modelos set html = $2, inicial = $2, css = $3, atributos = $4 where id = $1", [id, html, folha, JSON.stringify(at)])
    await capa(id).catch(() => {}); return { id, avisos }
  } catch (e) { await q("delete from modelos where id = $1", [id]); throw e }
}
/** O nome da outra pessoa: a parte do endereço que também aparece escrita na página. */
function marcaDe(dom: string, l: Lida) { const casa = dom.replace(/\.(myshopify|lovable|vercel|netlify|wixsite|webflow|framer)\.(com|app|io|website)$/, "").replace(/\.(com|net|org|co|gov)?\.?[a-z]{2,10}$/, "").split(".").at(-1) ?? "", junto = `${l.titulo} ${l.html.replace(/<[^>]+>/g, " ")}`.toLowerCase().replace(/[^\p{L}\d]+/gu, ""); return [casa, ...casa.split(/[-_]/)].find((x) => x.length > 3 && junto.includes(x.replace(/[^\p{L}\d]+/gu, ""))) ?? "" }
export const lerModelo = async (id: string, conta: string) => (await q<Modelo>("select id, nome, origem, ad, marca, html, css, atributos, modelado, mudado::text from modelos where id = $1 and conta = $2", [id, conta]))[0] as Modelo | undefined
const attrs = (x: { class: string; style: string; id: string }) => ["class", "id", "style"].map((k) => { const v = (x as any)[k]; return v ? ` ${k}="${String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"` : "" }).join("")
export const REGRA = "html{scroll-behavior:auto!important}*,*::before,*::after{animation-play-state:paused!important;transition:none!important}[data-aos],.aos-init,.wow,.reveal,.fade-in{opacity:1!important;transform:none!important;visibility:visible!important}"
/** O documento completo. editor: parado, para se poder mexer. */
export function documento(m: Pick<Modelo, "html" | "css" | "atributos" | "nome">, o: { editor?: boolean } = {}) { const a = m.atributos; return `<!DOCTYPE html><html lang="${a.lang}"${attrs(a.raiz)}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${m.nome.replace(/[<>&]/g, "")}</title><style>${m.css}</style>${o.editor ? `<style>${REGRA}</style>` : ""}</head><body${attrs(a.corpo)}>${m.html}</body></html>` }
/** Um documento sozinho, com as imagens lá dentro, para se fotografar sem internet. */
async function dentro(html: string) { const ids = [...new Set([...html.matchAll(/\/api\/ficheiro\?id=([\w-]{16})/g)].map((x) => x[1]))].slice(0, 60), fs = new Map((await q("select id, tipo, dados from ficheiros where id = any($1)", [ids])).map((f) => [f.id as string, `data:${f.tipo};base64,${Buffer.from(f.dados).toString("base64")}`])); return html.replace(/\/api\/ficheiro\?id=([\w-]{16})/g, (_, i) => fs.get(i) ?? "data:,") }
export async function capa(id: string) {
  const m = (await q<Modelo>("select id, nome, html, css, atributos from modelos where id = $1", [id]))[0]; if (!m) return; const f = await fotografar(await dentro(documento(m, { editor: true }))); if (!f) return
  const r = await guardarImagem(id, f, false); if (!r) return; const velha = m.atributos.capa; await q("update modelos set atributos = atributos || $2::jsonb where id = $1", [id, JSON.stringify({ capa: r })]); if (velha) await q("delete from ficheiros where id = $1 and modelo = $2", [velha.split("=")[1], id])
}
/** O que ainda é da outra pessoa, para o dono do modelo trocar antes de publicar. */
export async function porTrocar(m: Modelo) {
  const ids = [...new Set([...`${m.html}${m.css}`.matchAll(/\/api\/ficheiro\?id=([\w-]{16})/g)].map((x) => x[1]))], n = ids.length ? (await q("select count(*)::int as n from ficheiros where id = any($1) and original and tipo like 'image/%'", [ids]))[0].n as number : 0
  const texto = m.html.replace(/<[^>]+>/g, " "), marca = m.marca.length > 2 ? (texto.match(new RegExp(m.marca.replace(/[^\p{L}\d]+/gu, "[\\s._-]*"), "giu")) ?? []).length : 0
  return { imagens: n, marca, nome: m.marca, provas: (texto.match(/(testemunh|depoiment|avalia[çc]|reviews?|★|⭐|cliente satisfeit)/gi) ?? []).length, ligacoes: (m.html.match(/href="#"[^>]*data-fj-era|data-fj-era="[^"]*"[^>]*href="#"/g) ?? []).length }
}
