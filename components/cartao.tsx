"use client"
import { Bookmark, BookmarkCheck, EllipsisVertical, EyeOff, Play } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover"
import { pedir } from "./pedir"
export function Guardar({ id, ja }: { id: string; ja: boolean }) { const [g, setG] = useState(ja), [e, setE] = useState(false); return <button type="button" aria-pressed={g} aria-label={g ? "Tirar dos guardados" : "Guardar"} title={e ? "Não guardou. Tente outra vez." : g ? "Guardado" : "Guardar"} onClick={() => { const n = !g; setG(n); setE(false); pedir("anuncio", { id, acao: n ? "guardar" : "largar" }).catch(() => { setG(!n); setE(true) }) }} className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", g && "text-primary", e && "text-destructive")}>{g ? <BookmarkCheck className="size-[18px]" /> : <Bookmark className="size-[18px]" />}</button> }

// Um vídeo de cada vez, para não gastar a internet de quem está no telemóvel.
let fila: Promise<unknown> = Promise.resolve()
/** Há anúncios que chegam sem capa. Tira-se uma imagem do próprio vídeo e guarda-se, para a próxima vez já lá estar. */
function tirarCapa(src: string, id: string): Promise<string> {
  return new Promise((bom) => {
    const v = document.createElement("video"), fim = (u: string) => { clearTimeout(r); v.onloadedmetadata = v.onseeked = v.onerror = null; v.removeAttribute("src"); v.load(); bom(u) }, r = setTimeout(() => fim(""), 15_000)
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.onerror = () => fim("")
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2) }
    v.onseeked = () => { try { const k = Math.min(1, 480 / v.videoWidth), c = document.createElement("canvas"); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height); c.toBlob((b) => { if (!b) return fim(""); void fetch(`/api/capa?id=${encodeURIComponent(id)}`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: b }).catch(() => {}); fim(URL.createObjectURL(b)) }, "image/jpeg", 0.8) } catch { fim("") } }
    v.src = src
  })
}
/** O vídeo toca no próprio cartão, sem abrir o anúncio. */
export function Tocar({ src, nome, capa }: { src: string; nome: string; capa?: string }) {
  const [t, setT] = useState(false), [m, setM] = useState(false), [c, setC] = useState(""), eu = useRef<HTMLButtonElement>(null)
  useEffect(() => { const e = eu.current; if (!capa || !e) return; let vivo = true; const o = new IntersectionObserver((l) => { if (!l.some((x) => x.isIntersecting)) return; o.disconnect(); fila = fila.then(() => (vivo ? tirarCapa(src, capa).then((u) => { if (u && vivo) setC(u) }) : undefined)).catch(() => {}) }, { rootMargin: "200px" }); o.observe(e); return () => { vivo = false; o.disconnect() } }, [src, capa])
  if (t) return m ? <p role="status" className="absolute inset-0 z-10 grid place-items-center bg-black/80 p-5 text-center text-[15px] font-semibold text-white">Este vídeo já não está disponível na origem.</p> : <video src={src} controls autoPlay playsInline onError={() => setM(true)} className="absolute inset-0 z-10 size-full bg-black object-contain" />
  return <>{c ? <img src={c} alt={`Imagem do vídeo de ${nome}`} className="absolute inset-0 size-full object-cover" /> : null}<button ref={eu} type="button" onClick={() => setT(true)} aria-label={`Ver o vídeo de ${nome}`} className="absolute top-1/2 left-1/2 z-10 grid size-14 -translate-1/2 place-items-center rounded-full bg-black/70 text-white outline-none hover:bg-black focus-visible:ring-4 focus-visible:ring-white"><Play className="size-6" fill="currentColor" /></button></>
}

export function Mais({ id, nome }: { id: string; nome: string }) { const r = useRouter(), [e, setE] = useState(""); return <Popover><PopoverTrigger aria-label={`Mais opções de ${nome}`} className="relative z-10 -mt-1 -mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"><EllipsisVertical className="size-[18px]" /></PopoverTrigger><PopoverContent align="end"><button className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[15px] font-medium hover:bg-accent" onClick={() => pedir("anuncio", { id, acao: "esconder" }).then(() => r.refresh(), (x) => setE(x.message))}><EyeOff className="size-[18px]" />Esconder esta página</button>{e ? <p role="alert" className="px-2.5 pb-2 text-destructive">{e}</p> : null}</PopoverContent></Popover> }
