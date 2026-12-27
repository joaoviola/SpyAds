"use client"
import { Bookmark, BookmarkCheck, EllipsisVertical, EyeOff, Play } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover"
import { pedir } from "./pedir"
export function Guardar({ id, ja }: { id: string; ja: boolean }) { const [g, setG] = useState(ja), [e, setE] = useState(false); return <button type="button" aria-pressed={g} aria-label={g ? "Tirar dos guardados" : "Guardar"} title={e ? "Não guardou. Tente outra vez." : g ? "Guardado" : "Guardar"} onClick={() => { const n = !g; setG(n); setE(false); pedir("anuncio", { id, acao: n ? "guardar" : "largar" }).catch(() => { setG(!n); setE(true) }) }} className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50", g && "text-primary", e && "text-destructive")}>{g ? <BookmarkCheck className="size-[18px]" /> : <Bookmark className="size-[18px]" />}</button> }

/** O vídeo toca no próprio cartão, sem abrir o anúncio. */
export function Tocar({ src, nome }: { src: string; nome: string }) {
  const [t, setT] = useState(false), [m, setM] = useState(false)
  if (t) return m ? <p role="status" className="absolute inset-0 z-10 grid place-items-center bg-black/80 p-5 text-center text-[15px] font-semibold text-white">Este vídeo já não está disponível na origem.</p> : <video src={src} controls autoPlay playsInline onError={() => setM(true)} className="absolute inset-0 z-10 size-full bg-black object-contain" />
  return <button type="button" onClick={() => setT(true)} aria-label={`Ver o vídeo de ${nome}`} className="absolute top-1/2 left-1/2 z-10 grid size-14 -translate-1/2 place-items-center rounded-full bg-black/70 text-white outline-none hover:bg-black focus-visible:ring-4 focus-visible:ring-white"><Play className="size-6" fill="currentColor" /></button>
}

export function Mais({ id, nome }: { id: string; nome: string }) { const r = useRouter(), [e, setE] = useState(""); return <Popover><PopoverTrigger aria-label={`Mais opções de ${nome}`} className="relative z-10 -mt-1 -mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"><EllipsisVertical className="size-[18px]" /></PopoverTrigger><PopoverContent align="end"><button className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[15px] font-medium hover:bg-accent" onClick={() => pedir("anuncio", { id, acao: "esconder" }).then(() => r.refresh(), (x) => setE(x.message))}><EyeOff className="size-[18px]" />Esconder esta página</button>{e ? <p role="alert" className="px-2.5 pb-2 text-destructive">{e}</p> : null}</PopoverContent></Popover> }
