"use client"
import { LoaderCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { pedir } from "./pedir"
/** Biblioteca quase vazia: vai buscar anúncios sozinho, em três voltas, e mostra o que está a fazer. */
export function Encher({ tem }: { tem: number }) {
  const r = useRouter(), [n, setN] = useState(tem), [e, setE] = useState(""), [fim, setFim] = useState(false), ja = useRef(false)
  useEffect(() => { if (ja.current) return; ja.current = true; (async () => { try { for (let i = 0; i < 3; i++) { const j = await pedir<{ total: number }>("encher"); setN(j.total); r.refresh() } } catch (x) { setE((x as Error).message) } setFim(true) })() }, [r])
  if (fim && !e) return null
  return <p role={e ? "alert" : "status"} className="flex items-center gap-3 rounded-2xl border bg-card p-4 font-medium">{e ? e : <><LoaderCircle className="size-5 animate-spin text-primary" />A trazer anúncios verdadeiros do TikTok. Já tem {n}.</>}</p>
}
