"use client"
import { Bookmark, BookmarkCheck, Download, EllipsisVertical, EyeOff, LoaderCircle, Play, Route } from "lucide-react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent } from "./ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover"
import { pedir } from "./pedir"
export function Guardar({ id, ja }: { id: string; ja: boolean }) { const [g, setG] = useState(ja), [e, setE] = useState(false); return <button type="button" aria-pressed={g} aria-label={g ? "Tirar dos guardados" : "Guardar"} title={e ? "Não guardou. Tente outra vez." : g ? "Guardado" : "Guardar"} onClick={() => { const n = !g; setG(n); setE(false); pedir("anuncio", { id, acao: n ? "guardar" : "largar" }).catch(() => { setG(!n); setE(true) }) }} className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", g && "text-primary", e && "text-destructive")}>{g ? <BookmarkCheck className="size-[18px]" /> : <Bookmark className="size-[18px]" />}</button> }

// Quatro vídeos de cada vez: rápido, sem entupir a internet de quem está no telemóvel.
const filas: Promise<unknown>[] = [0, 1, 2, 3].map(() => Promise.resolve()); let vez = 0
/** Há anúncios que chegam sem capa. Tira-se uma imagem do próprio vídeo e guarda-se, para a próxima vez já lá estar. */
function tirarCapa(src: string, id: string): Promise<string> {
  return new Promise((bom) => { let tenta = 0
    const v = document.createElement("video"), fim = (u: string) => { clearTimeout(r); v.onloadedmetadata = v.onseeked = v.onerror = null; v.removeAttribute("src"); v.load(); bom(u) }, r = setTimeout(() => fim(""), 15_000)
    v.muted = true; v.playsInline = true; v.preload = "metadata"; v.onerror = () => fim("")
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2) }
    v.onseeked = () => { try { const k = Math.min(1, 480 / v.videoWidth), c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(v, 0, 0, c.width, c.height)
      // Muitos vídeos abrem a preto: procura-se um momento com imagem.
      const p = x.getImageData(0, 0, c.width, c.height).data; let luz = 0, n = 0; for (let i = 0; i < p.length; i += 1600) { luz += (p[i] + p[i + 1] + p[i + 2]) / 3; n++ } if (luz / n < 16 && tenta++ < 2 && v.duration > 3) { v.currentTime = v.duration * (tenta === 1 ? 0.3 : 0.6); return }
      c.toBlob((b) => { if (!b) return fim(""); void fetch(`/api/capa?id=${encodeURIComponent(id)}`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: b }).catch(() => {}); fim(URL.createObjectURL(b)) }, "image/jpeg", 0.8) } catch { fim("") } }
    v.src = src
  })
}
/** O vídeo toca no próprio cartão, sem abrir o anúncio. */
export function Tocar({ src, nome, capa }: { src: string; nome: string; capa?: string }) {
  const [t, setT] = useState(false), [m, setM] = useState(false), [c, setC] = useState(""), eu = useRef<HTMLButtonElement>(null)
  useEffect(() => { const e = eu.current; if (!capa || !e || (navigator as any).connection?.saveData) return; let vivo = true; const o = new IntersectionObserver((l) => { if (!l.some((x) => x.isIntersecting)) return; o.disconnect(); const k = vez++ % filas.length; filas[k] = filas[k].then(() => (vivo ? tirarCapa(src, capa).then((u) => { if (u && vivo) setC(u) }) : undefined)).catch(() => {}) }, { rootMargin: "200px" }); o.observe(e); return () => { vivo = false; o.disconnect() } }, [src, capa])
  if (t) return m ? <p role="status" className="absolute inset-0 z-10 grid place-items-center bg-black/80 p-5 text-center text-[15px] font-semibold text-white">Este vídeo já não está disponível na origem.</p> : <video src={src} controls autoPlay playsInline onError={() => setM(true)} className="absolute inset-0 z-10 size-full bg-black object-contain" />
  return <>{c ? <img src={c} alt={`Imagem do vídeo de ${nome}`} className="absolute inset-0 size-full object-cover" /> : null}<button ref={eu} type="button" onClick={() => setT(true)} aria-label={`Ver o vídeo de ${nome}`} className="absolute top-1/2 left-1/2 z-10 grid size-14 -translate-1/2 place-items-center rounded-full bg-black/70 text-white outline-none hover:bg-black focus-visible:ring-4 focus-visible:ring-white"><Play className="size-6" fill="currentColor" /></button></>
}

export function Mais({ id, nome }: { id: string; nome: string }) { const r = useRouter(), [e, setE] = useState(""); return <Popover><PopoverTrigger aria-label={`Mais opções de ${nome}`} className="relative z-10 -mt-1 -mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"><EllipsisVertical className="size-[18px]" /></PopoverTrigger><PopoverContent align="end"><button className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[15px] font-medium hover:bg-accent" onClick={() => pedir("anuncio", { id, acao: "esconder" }).then(() => r.refresh(), (x) => setE(x.message))}><EyeOff className="size-[18px]" />Esconder esta página</button>{e ? <p role="alert" className="px-2.5 pb-2 text-destructive">{e}</p> : null}</PopoverContent></Popover> }

const Percurso = dynamic(() => import("./versoes").then((m) => m.Percurso))
/** Um clique segue o funil do anúncio até ao pagamento e diz se há cloaker, sem sair da lista. Também se pode colar outro link. */
export function VerFunil({ id = "", nome = "Oferta", link = "", className }: { id?: string; nome?: string; link?: string; className?: string }) {
  const [a, setA] = useState(false), [url, setUrl] = useState("")
  return <><button data-pode="funil" type="button" onClick={() => { setUrl(""); setA(true) }} className={className ?? "flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border text-[15px] font-semibold outline-none hover:border-primary hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"}><Route className="size-[18px]" />Funil e cloaker</button>
    {a ? <Dialog open onOpenChange={setA}><DialogContent title="Funil e cloaker"><div className="grid grid-cols-[minmax(0,1fr)] gap-5"><p className="text-muted-foreground">{id ? `Sigo a página para onde este anúncio de ${nome} leva, como cliente e como quem verifica, e digo se é a mesma.` : "Cole o link da oferta. Abro-a como cliente e como quem verifica anúncios, comparo, e sigo o funil até ao pagamento."}</p>
      <form className="flex flex-wrap gap-2 sm:flex-nowrap" onSubmit={(e) => { e.preventDefault(); const t = String(new FormData(e.currentTarget).get("url")).trim(); if (t) setUrl(/^https?:\/\//i.test(t) ? t : `https://${t}`) }}><input name="url" defaultValue={link} inputMode="url" autoCapitalize="none" spellCheck={false} required aria-label="Link da oferta" placeholder="https://a-oferta.com" className="h-11 min-w-0 flex-1 basis-56 rounded-lg border border-input bg-transparent px-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" /><button className="min-h-11 rounded-lg bg-primary px-5 font-semibold text-primary-foreground outline-none hover:opacity-90 focus-visible:ring-[3px] focus-visible:ring-ring/50">Seguir o link</button></form>
      {url ? <Percurso key={url} url={url} nome={nome} /> : id ? <Percurso id={id} nome={nome} /> : null}</div></DialogContent></Dialog> : null}</>
}
/** Prepara a página seguinte em segundo plano: tira as capas que faltam e deixa as outras já descarregadas. */
export function Preparar({ l }: { l: { id: string; tem: boolean; n: number }[] }) {
  useEffect(() => {
    if (!l.length || (navigator as any).connection?.saveData) return; let vivo = true
    const t = setTimeout(() => { for (const a of l) { if (a.tem) { new Image().src = `/api/miniatura?id=${encodeURIComponent(a.id)}`; continue } if (a.n < 0) continue; const k = vez++ % filas.length; filas[k] = filas[k].then(() => (vivo ? tirarCapa(`/api/media?id=${encodeURIComponent(a.id)}&n=${a.n}`, a.id).then((u) => { if (u) URL.revokeObjectURL(u) }) : undefined)).catch(() => {}) } }, 2500)
    return () => { vivo = false; clearTimeout(t) }
  }, [l])
  return null
}

/** Baixar existe em todos os anúncios. Se o ficheiro ainda não chegou, vai-se buscá-lo nesse momento. */
export function Baixar({ id, n, original, className, texto = "Baixar" }: { id: string; n: number; original: string; className?: string; texto?: string }) {
  const [a, setA] = useState(false), [e, setE] = useState(false), puxa = (k: number) => { const l = document.createElement("a"); l.href = `/api/media?id=${encodeURIComponent(id)}&n=${k}&baixar=1`; l.download = ""; document.body.append(l); l.click(); l.remove() }
  const faz = async () => { if (n >= 0) return puxa(n); setA(true); try { const j = await pedir("pecas", { ids: [id] }); if (j.tem.includes(id)) puxa(0); else setE(true) } catch { setE(true) } setA(false) }
  if (e) return <a href={original} target="_blank" rel="noreferrer" className={className} title="A rede não entregou o ficheiro. Abre o anúncio na biblioteca oficial."><Download className="size-[18px]" />Abrir original</a>
  return <button data-pode="baixar" type="button" disabled={a} onClick={faz} className={className}>{a ? <LoaderCircle className="size-[18px] animate-spin" /> : <Download className="size-[18px]" />}{texto}</button>
}
/** Traz o criativo verdadeiro dos anúncios que estão à vista e ainda não o têm. Cada punhado aparece assim que chega. */
export function Imagens({ ids }: { ids: string[] }) {
  const r = useRouter(), ja = useRef(new Set<string>()), k = ids.join()
  useEffect(() => { let vivo = true; void (async () => { const l = ids.filter((x) => !ja.current.has(x)); for (let i = 0; i < l.length && vivo; i += 6) { const vez = l.slice(i, i + 6); for (const x of vez) ja.current.add(x); const j = await pedir("pecas", { ids: vez }).catch(() => null); if (!j) return; if (vivo && j.feitas) r.refresh(); if (!j.feitas && j.falhas) return } })(); return () => { vivo = false } }, [k]) // eslint-disable-line
  return null
}
