import type { Ad } from "@/lib/ads"
import { nivel } from "@/lib/classificar"
import { nomePais } from "@/lib/regioes"
import { mediaBoa } from "@/lib/media-boa"
import { Guardar, Mais, Tocar, VerFunil } from "./cartao"
import { Ic } from "./icones"
import { CalendarDays, ChartNoAxesCombined, Eye, Globe, Layers, PanelsTopLeft, Share2, ThumbsUp, Users, Wallet } from "lucide-react"
import { FALTA, metricas, type IdMetrica } from "@/lib/metricas"
export { mediaBoa }
const REDES: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", audience_network: "Audience Network", marketplace: "Marketplace", whatsapp: "WhatsApp", threads: "Threads", tiktok: "TikTok" }
export const redes = (l: string[]) => l.map((x) => REDES[x] ?? x)
export const num = (n: number) => n.toLocaleString("pt-PT")
export const dias = (n: number | null) => (n == null ? "data desconhecida" : n === 0 ? "começou hoje" : n === 1 ? "1 dia" : `${num(n)} dias`)
const SINAL: Record<string, [string, string]> = { facebook: ["Facebook", "Facebook"], instagram: ["Instagram", "Instagram"], tiktok: ["MusicNote", "TikTok"], messenger: ["Send", "Messenger"], whatsapp: ["Message", "WhatsApp"], threads: ["AlternateEmail", "Threads"], audience_network: ["Hub", "Audience Network"], marketplace: ["Storefront", "Marketplace"] }
/** A classificação pelo tempo no ar. Só os vencedores têm contorno a brilhar, e só o contorno mexe. */
export function Selo({ p, grande }: { p: number; grande?: boolean }) { const n = nivel(p); return <span title={n.dias} className={`selo selo-${n.id} ${grande ? "h-8 px-3 text-[15px]" : "h-6 px-2 text-[13px]"}`}>{p >= 5 ? <Ic n="LocalFireDepartment" className="size-4" /> : null}{n.nome}</span> }
export const bordo = (p: number) => (p >= 5 ? `cor-${nivel(p).id}` : "")
export const ICONES: Record<IdMetrica, any> = { gostos: ThumbsUp, partilhas: Share2, visualizacoes: Eye, impressoes: ChartNoAxesCombined, alcance: Users, investimento: Wallet, variacoes: Layers }
/** Só os números que a fonte deu. O que ela não publica não ocupa lugar. */
function Numeros({ a }: { a: Ad }) {
  const l = metricas(a).filter((m) => m.v), N = (I: any, v: string, t: string, falta = false, k = t) => <li key={k} title={t} className={`flex items-center gap-1 whitespace-nowrap ${falta ? "text-muted-foreground" : ""}`}><I className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><b className={falta ? "font-normal" : ""}>{v}</b><span className="sr-only">{t}</span></li>
  return <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">{N(CalendarDays, a.dias == null ? "n/d" : a.dias === 0 ? "hoje" : `${num(a.dias)} d`, a.dias == null ? `Dias no ar: ${FALTA}` : a.ativo ? "dias no ar" : "dias que correu", a.dias == null)}{l.map((m) => N(ICONES[m.id], m.curto ?? "n/d", `${m.nome}: ${m.v ? `${m.v} (${m.origem})` : FALTA}`, !m.v, m.id))}{(a.total ?? 0) > 1 ? N(PanelsTopLeft, num(a.total!), "anúncios desta página") : null}</ul>
}
/** A Meta não envia a imagem por esta porta: mostra-se o anúncio tal como foi escrito, em vez de um quadrado vazio. */
const Escrito = ({ a }: { a: Ad }) => { const t = a.texto || (/^[\w.-]+\.\w{2,}$/.test(a.titulo) ? "" : a.titulo), falta = a.rede === "meta" && !a.media?.length; return <div className="flex size-full min-w-0 flex-col bg-card p-4 pt-14 text-left"><p className="flex min-w-0 items-center gap-2.5"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{(a.anunciante || "A")[0].toUpperCase()}</span><b className="truncate">{a.anunciante || "Anunciante"}</b></p><p className="mt-3 line-clamp-[9] text-[15px] leading-snug break-words whitespace-pre-line">{t || "Este anúncio não tem texto."}</p>{a.texto && a.titulo && a.titulo !== a.texto ? <p className="mt-auto line-clamp-2 rounded-lg bg-secondary p-2.5 text-[15px] leading-snug font-bold">{a.titulo}</p> : null}{falta ? <p className={`${a.texto && a.titulo ? "mt-2" : "mt-auto"} text-[13px] text-muted-foreground`}>Imagem ou vídeo em Ver original</p> : null}</div> }
export function Capa({ a, className = "", src, limpa }: { a: Pick<Ad, "id" | "tem_thumb" | "capa_pagina" | "texto" | "titulo" | "formato" | "anunciante">; className?: string; src?: string; limpa?: boolean }) {
  return <div className={`relative grid place-items-center overflow-hidden bg-secondary ${className}`}>{a.tem_thumb ? <img src={src ?? `/api/miniatura?id=${encodeURIComponent(a.id)}`} alt={`Imagem do anúncio de ${a.anunciante}`} loading="lazy" decoding="async" className="size-full object-cover" /> : limpa ? null : <Escrito a={a as Ad} />}{a.capa_pagina && a.tem_thumb ? <span className="absolute inset-x-0 bottom-0 bg-black/70 px-3 py-1.5 text-center text-[13px] font-semibold text-white">Imagem do site, não do anúncio</span> : null}{a.formato === "video" && a.tem_thumb && !a.capa_pagina && !limpa ? <span className="absolute grid size-12 place-items-center rounded-full bg-black/60 text-white"><Ic n="PlayArrow" className="size-6" /></span> : null}</div>
}
export const baixavel = (a: Ad) => a.media.findIndex((m) => mediaBoa(m.url))
/** Só os países que a rede confirmou. Quando não se sabe, diz-se. */
export const vistoEm = (a: Pick<Ad, "paises" | "rede">) => a.paises.length ? `Visto em ${a.paises.slice(0, 2).map(nomePais).join(", ")}${a.paises.length > 2 ? ` e mais ${a.paises.length - 2}` : ""}` : a.rede === "tiktok" ? "Visto na Europa, país por confirmar" : "País por confirmar"
const PILULA = "inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-[15px] font-semibold", SO = "grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground", ETIQUETA = "absolute right-2.5 bottom-2.5 rounded-full px-2.5 py-0.5 text-[13px] font-bold"
export function Anuncio({ a, extra, lugar, n }: { a: Ad; extra?: string; lugar?: number; n?: number }) {
  const m = baixavel(a), v = a.media.findIndex((x) => x.tipo === "video" && mediaBoa(x.url)), destino = a.link || (a.dominio ? `https://${a.dominio}` : ""), h = `/anuncio/${encodeURIComponent(a.id)}`
  return <article className={`cartao flex flex-col overflow-hidden rounded-2xl border bg-card ${bordo(a.pontos)}`}>
    <div className="relative"><Capa a={a.tem_thumb || v >= 0 || m < 0 ? a : { ...a, tem_thumb: true }} src={a.tem_thumb || v >= 0 || m < 0 ? undefined : `/api/media?id=${encodeURIComponent(a.id)}&n=${m}`} limpa={v >= 0} className="aspecto" />{v >= 0 ? <Tocar src={`/api/media?id=${encodeURIComponent(a.id)}&n=${v}`} nome={a.anunciante} capa={a.tem_thumb ? undefined : a.id} /> : null}
      <div className="absolute top-2.5 right-2.5"><Selo p={a.pontos} /></div>
      <div className="absolute top-2.5 left-2.5 flex gap-1">{(a.plataformas.length ? a.plataformas : [a.rede]).slice(0, a.pontos === 6 ? 2 : 3).map((x) => SINAL[x] ? <span key={x} title={SINAL[x][1]} className="grid size-7 place-items-center rounded-full bg-black/65 text-white"><Ic n={SINAL[x][0]} className="size-[15px]" /></span> : null)}</div>
      {lugar ? <span className="absolute -bottom-1.5 left-2.5 text-7xl leading-[.95] font-extrabold text-white tabular-nums [text-shadow:0_2px_10px_rgba(0,0,0,.75)]">{lugar}</span> : null}
      {!a.ativo ? <span className={`${ETIQUETA} bg-black/70 text-white`}>Parado</span> : a.dias != null && a.dias <= 7 ? <span className={`${ETIQUETA} bg-white text-[#14151a]`}>Novo</span> : null}</div>
    <div className="flex flex-1 flex-col gap-2.5 p-3.5">
      <div className="flex items-start gap-1"><div className="min-w-0 flex-1"><h3 className="truncate text-base font-bold"><a href={h} className="hover:text-primary">{n ? <span className="font-semibold text-muted-foreground tabular-nums">{n}. </span> : null}{a.anunciante || "Anunciante"}</a></h3><p className="truncate text-[15px] text-muted-foreground">{a.titulo || a.texto || a.dominio || "Sem texto"}</p></div><Mais id={a.id} nome={a.anunciante} /></div>
      {extra ? <p className="text-[15px] font-semibold text-primary">{extra}</p> : null}
      <p className="flex min-w-0 items-center gap-1.5 text-[15px] text-muted-foreground" title={a.paises.map(nomePais).join(", ")}><Globe className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{vistoEm(a)}</span></p>
      <Numeros a={a} />
      <div className="mt-auto grid gap-2"><VerFunil id={a.id} nome={a.anunciante} link={a.link} />
        <div className="flex items-center gap-1">{m >= 0 ? <a href={`/api/media?id=${encodeURIComponent(a.id)}&n=${m}&baixar=1`} data-pode="baixar" className={`${PILULA} mr-auto bg-secondary hover:bg-primary hover:text-primary-foreground`}><Ic n="Download" className="size-[18px]" />Baixar</a> : <a href={a.biblioteca} target="_blank" rel="noreferrer" className={`${PILULA} mr-auto bg-secondary`}>Ver original</a>}{destino ? <><a href={destino} target="_blank" rel="noreferrer noopener" title="Visitar a página" aria-label="Visitar a página" className={SO}><Ic n="OpenInNew" className="size-5" /></a><a href={`/modelar?${new URLSearchParams({ url: destino, nome: (a.titulo || a.anunciante).slice(0, 120), ad: a.id })}`} data-pode="modelar" title="Modelar a página" aria-label="Modelar a página" className={SO}><Ic n="DesignServices" className="size-5" /></a></> : null}<Guardar id={a.id} ja={a.guardado} /></div></div>
    </div>
  </article>
}
export const Grelha = ({ ads, extra, lugares, desde }: { ads: Ad[]; extra?: (a: Ad) => string; lugares?: boolean; desde?: number }) => <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-5">{ads.map((a, i) => <Anuncio key={a.id} a={a} extra={extra?.(a)} lugar={lugares ? (desde ?? 1) + i : undefined} n={desde && !lugares ? desde + i : undefined} />)}</div>
