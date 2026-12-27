"use client"
import { LoaderCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, type ComponentProps, type ReactNode } from "react"
import { Button } from "./ui/button"
import { Dialog, DialogClose, DialogContent } from "./ui/dialog"
import { pedir } from "./pedir"
/** Um botão que faz uma coisa no servidor, diz o que aconteceu e, se for preciso, confirma antes. */
export function Acao({ rota, dados, children, feito, confirma, ir, ...p }: Omit<ComponentProps<typeof Button>, "onClick"> & { rota: string; dados?: object; feito?: string; confirma?: string; ir?: string; children: ReactNode }) {
  const [a, setA] = useState(false), [m, setM] = useState<{ t: string; mau?: boolean } | null>(null), [c, setC] = useState(false), r = useRouter()
  const faz = async () => { setC(false); setA(true); setM(null); try { const j = await pedir(rota, dados); setM({ t: j.mensagem ?? feito ?? "" }); if (ir) r.push(ir); r.refresh() } catch (e) { setM({ t: (e as Error).message, mau: true }) } setA(false) }
  return <span className="inline-flex flex-wrap items-center gap-2"><Button type="button" disabled={a} onClick={() => (confirma ? setC(true) : faz())} {...p}>{a ? <LoaderCircle className="animate-spin" /> : null}{children}</Button><span role="status" className={m?.mau ? "text-[15px] font-medium text-destructive" : "text-[15px] text-muted-foreground"}>{m?.t}</span>
    {confirma ? <Dialog open={c} onOpenChange={setC}><DialogContent title="Tem a certeza?"><p>{confirma}</p><div className="flex justify-end gap-2"><DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose><Button variant="destructive" onClick={faz}>Sim, continuar</Button></div></DialogContent></Dialog> : null}</span>
}
