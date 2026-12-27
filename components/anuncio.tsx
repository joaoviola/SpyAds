import type { Ad } from "@/lib/ads"
import { nivel } from "@/lib/classificar"
import { nomePais } from "@/lib/regioes"
import { mediaBoa } from "@/lib/media-boa"
import { Guardar, Mais, Tocar, VerFunil } from "./cartao"
import { Ic } from "./icones"
export { mediaBoa }
const REDES: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", audience_network: "Audience Network", marketplace: "Marketplace", whatsapp: "WhatsApp", threads: "Threads", tiktok: "TikTok" }
export const redes = (l: string[]) => l.map((x) => REDES[x] ?? x)
export const num = (n: number) => n.toLocaleString("pt-PT")
export const dias = (n: number | null) => (n == null ? "data desconhecida" : n === 0 ? "começou hoje" : n === 1 ? "1 dia" : `${num(n)} dias`)
const SINAL: Record<string, [string, string]> = { facebook: ["Facebook", "Facebook"], instagram: ["Instagram", "Instagram"], tiktok: ["MusicNote", "TikTok"], messenger: ["Send", "Messenger"], whatsapp: ["Message", "WhatsApp"], threads: ["AlternateEmail", "Threads"], audience_network: ["Hub", "Audience Network"], marketplace: ["Storefront", "Marketplace"] }
/** Vermelho com fogo: vencedor. Verde: a crescer. */
export function Selo({ p, grande }: { p: number; grande?: boolean }) { const n = nivel(p).id, c = `inline-flex items-center gap-1 rounded-full font-bold text-white ${grande ? "h-8 px-3 text-[15px]" : "h-6 px-2 text-[13px]"}`; if (n === "vencedor") return <span className={`selo-fogo bg-fogo ${c}`}><Ic n="LocalFireDepartment" className="chama-ico size-4" />Vencedor</span>; if (n === "promissor") return <span className={`bg-verde ${c}`}><Ic n="TrendingUp" className="size-4" />Promissor</span>; return null }
export const bordo = (p: number) => ({ vencedor: "arde", promissor: "cresce", teste: "" })[nivel(p).id] ?? ""
export function Capa({ a, className = "", src, limpa }: { a: Pick<Ad, "id" | "tem_thumb" | "texto" | "titulo" | "formato" | "anunciante">; className?: string; src?: string; limpa?: boolean }) {
  return <div className={`relative grid place-items-center overflow-hidden bg-secondary ${className}`}>{a.tem_thumb ? <img src={src ?? `/api/miniatura?id=${encodeURIComponent(a.id)}`} alt={`Imagem do anúncio de ${a.anunciante}`} loading="lazy" decoding="async" className="size-full object-cover" /> : limpa ? null : <p className="line-clamp-5 p-5 font-semibold text-muted-foreground">{a.titulo || a.texto || (a.formato === "texto" || (a as Partial<Ad>).media?.length === 0 ? "Anúncio só de texto, sem imagem nem vídeo" : "Sem imagem")}</p>}{a.formato === "video" && a.tem_thumb && !limpa ? <span className="absolute grid size-12 place-items-center rounded-full bg-black/60 text-white"><Ic n="PlayArrow" className="size-6" /></span> : null}</div>
}
export const baixavel = (a: Ad) => a.media.findIndex((m) => mediaBoa(m.url))
/** Só os países que a rede confirmou. Quando não se sabe, diz-se. */
export const vistoEm = (a: Pick<Ad, "paises" | "rede">) => a.paises.length ? `Visto em ${a.paises.slice(0, 2).map(nomePais).join(", ")}${a.paises.length > 2 ? ` e mais ${a.paises.length - 2}` : ""}` : a.rede === "tiktok" ? "Visto na Europa, país por confirmar" : "País por confirmar"
const PILULA = "inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-[15px] font-semibold", SO = "grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground", ETIQUETA = "absolute right-2.5 bottom-2.5 rounded-full px-2.5 py-0.5 text-[13px] font-bold"
export function Anuncio({ a, extra, lugar, n }: { a: Ad; extra?: string; lugar?: number; n?: number }) {
  const m = baixavel(a), v = a.media.findIndex((x) => x.tipo === "video" && mediaBoa(x.url)), destino = a.link || (a.dominio ? `https://${a.dominio}` : ""), h = `/anuncio/${encodeURIComponent(a.id)}`
  const N = (i: string, y: string, t: string) => <span title={t} className="flex items-center gap-1"><Ic n={i} className="size-[17px] text-muted-foreground" /><b className="whitespace-nowrap">{y}</b><span className="sr-only">{t}</span></span>
  return <article className={`cartao flex flex-col overflow-hidden rounded-2xl border bg-card ${bordo(a.pontos)}`}>
    <div className="relative"><Capa a={a.tem_thumb || v >= 0 || m < 0 ? a : { ...a, tem_thumb: true }} src={a.tem_thumb || v >= 0 || m < 0 ? undefined : `/api/media?id=${encodeURIComponent(a.id)}&n=${m}`} limpa={v >= 0} className="aspecto" />{v >= 0 ? <Tocar src={`/api/media?id=${encodeURIComponent(a.id)}&n=${v}`} nome={a.anunciante} capa={a.tem_thumb ? undefined : a.id} /> : null}
      <div className="absolute top-2.5 right-2.5"><Selo p={a.pontos} /></div>
      <div className="absolute top-2.5 left-2.5 flex gap-1">{(a.plataformas.length ? a.plataformas : [a.rede]).slice(0, 4).map((x) => SINAL[x] ? <span key={x} title={SINAL[x][1]} className="grid size-7 place-items-center rounded-full bg-black/65 text-white"><Ic n={SINAL[x][0]} className="size-[15px]" /></span> : null)}</div>
      {lugar ? <span className="absolute -bottom-1.5 left-2.5 text-7xl leading-[.95] font-extrabold text-white tabular-nums [text-shadow:0_2px_10px_rgba(0,0,0,.75)]">{lugar}</span> : null}
      {!a.ativo ? <span className={`${ETIQUETA} bg-black/70 text-white`}>Parado</span> : a.dias != null && a.dias <= 7 ? <span className={`${ETIQUETA} bg-white text-[#14151a]`}>Novo</span> : null}</div>
    <div className="flex flex-1 flex-col gap-2.5 p-3.5">
      <div className="flex items-start gap-1"><div className="min-w-0 flex-1"><h3 className="truncate text-base font-bold"><a href={h} className="hover:text-primary">{n ? <span className="font-semibold text-muted-foreground tabular-nums">{n}. </span> : null}{a.anunciante || "Anunciante"}</a></h3><p className="truncate text-[15px] text-muted-foreground">{a.titulo || a.texto || a.dominio || "Sem texto"}</p></div><Mais id={a.id} nome={a.anunciante} /></div>
      {extra ? <p className="text-[15px] font-semibold text-primary">{extra}</p> : null}
      <p className="truncate text-[15px] text-muted-foreground" title={a.paises.map(nomePais).join(", ")}>{vistoEm(a)}</p>
      <div className="flex min-w-0 items-center gap-3 text-[15px]">{N("CalendarMonth", a.dias == null ? "?" : `${num(a.dias)} d`, a.ativo ? "dias no ar" : "dias que correu")}{N("ContentCopy", num(a.versoes), "versões do mesmo criativo")}{N("Layers", a.total ? num(a.total) : "?", "anúncios desta página")}</div>
      <div className="mt-auto grid gap-2"><VerFunil id={a.id} nome={a.anunciante} link={a.link} />
        <div className="flex items-center gap-1">{m >= 0 ? <a href={`/api/media?id=${encodeURIComponent(a.id)}&n=${m}&baixar=1`} className={`${PILULA} mr-auto bg-secondary hover:bg-primary hover:text-primary-foreground`}><Ic n="Download" className="size-[18px]" />Baixar</a> : <a href={a.biblioteca} target="_blank" rel="noreferrer" className={`${PILULA} mr-auto bg-secondary`}>Ver original</a>}{destino ? <><a href={destino} target="_blank" rel="noreferrer noopener" title="Visitar a página" aria-label="Visitar a página" className={SO}><Ic n="OpenInNew" className="size-5" /></a><a href={`/modelar?${new URLSearchParams({ url: destino, nome: (a.titulo || a.anunciante).slice(0, 120), ad: a.id })}`} title="Modelar a página" aria-label="Modelar a página" className={SO}><Ic n="DesignServices" className="size-5" /></a></> : null}<Guardar id={a.id} ja={a.guardado} /></div></div>
    </div>
  </article>
}
export const Grelha = ({ ads, extra, lugares, desde }: { ads: Ad[]; extra?: (a: Ad) => string; lugares?: boolean; desde?: number }) => <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4">{ads.map((a, i) => <Anuncio key={a.id} a={a} extra={extra?.(a)} lugar={lugares ? (desde ?? 1) + i : undefined} n={desde && !lugares ? desde + i : undefined} />)}</div>
