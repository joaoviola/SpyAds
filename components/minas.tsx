"use client"
import { LoaderCircle, Pickaxe, Square } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { PLATAFORMAS } from "@/lib/classificar"
import { NICHOS } from "@/lib/nichos"
import { PAISES } from "@/lib/regioes"
import { Button } from "./ui/button"
import { Input, Label, NativeSelect } from "./ui/input"
import { CamposAviso, guardarAviso } from "./avisos"
import { pedir } from "./pedir"
export function NovaMina() {
  const r = useRouter(), [n, setN] = useState("cursos"), [e, setE] = useState(""), [a, setA] = useState(false)
  return <form className="grid gap-5 rounded-2xl border bg-card p-5" onSubmit={async (x) => { x.preventDefault(); const d = Object.fromEntries(new FormData(x.currentTarget)); setA(true); setE(""); try { const { mina } = await guardarAviso(async () => (await pedir("minas", { acao: "criar", nicho: n, palavras: d.palavras, rede: d.rede, pais: d.pais, plataforma: d.plataforma, dias: d.dias, tela: d.tela })).id, d); r.push(`/minerador?m=${mina}&ja=1`) } catch (y) { setE((y as Error).message) } setA(false) }}>
    <fieldset><legend className="mb-2 font-bold">Nicho</legend><div className="flex flex-wrap gap-2">{NICHOS.map((x) => <button key={x.id} type="button" aria-pressed={n === x.id} onClick={() => setN(n === x.id ? "" : x.id)} className={`min-h-10 rounded-lg border px-3 text-[15px] font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${n === x.id ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-input"}`}>{x.nome}</button>)}</div></fieldset>
    <Label>Palavras suas, separadas por vírgulas<Input name="palavras" maxLength={400} placeholder="escova alisadora, cabelo liso" /></Label>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><Label>Rede<NativeSelect name="rede"><option value="">Todas</option><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="tiktok">TikTok</option></NativeSelect></Label><Label>País<NativeSelect name="pais"><option value="">Todo o mundo</option>{Object.entries(PAISES).sort((x, y) => x[1].localeCompare(y[1], "pt")).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</NativeSelect></Label><Label>Plataforma de venda<NativeSelect name="plataforma"><option value="">Qualquer</option>{PLATAFORMAS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</NativeSelect></Label><Label>No ar há<NativeSelect name="dias"><option value="0">Qualquer tempo</option><option value="15">15 dias ou mais</option><option value="30">30 dias ou mais</option><option value="45">45 dias ou mais</option><option value="90">90 dias ou mais</option></NativeSelect></Label><Label>Posicionamento<NativeSelect name="tela"><option value="">Qualquer</option><option value="vertical">Stories e Reels</option><option value="feed">Feed</option><option value="horizontal">Horizontal</option></NativeSelect></Label></div><CamposAviso />
    <p role="alert" className="font-medium text-destructive empty:hidden">{e}</p><div><Button size="lg" disabled={a}><Pickaxe />Minerar</Button></div></form>
}
/** Dá várias voltas seguidas e vai mostrando o que encontra. Fechada a página, continua em segundo plano, mais devagar. */
export function Minerar({ id, sozinho }: { id: string; sozinho: boolean }) {
  const r = useRouter(), [a, setA] = useState(false), [t, setT] = useState(""), para = useRef(false), ja = useRef(false)
  const corre = async () => { setA(true); para.current = false; let novos = 0, i = 0; for (; i < 8 && !para.current; i++) { if (!i) setT("A começar. A primeira volta demora uns segundos."); try { const j = await pedir("minas", { acao: "minerar", id }); novos += j.novos; if (para.current) break; setT(`Procurei “${j.palavra}”: ${j.trazidos} anúncios, ${j.novos} novos. ${j.ofertas} ofertas nesta mina.`); r.refresh() } catch (e) { const s = (e as { status?: number }).status; setT(s && s < 500 ? (e as Error).message : "Uma rede não respondeu. Continua em segundo plano."); if (s && s < 500) { setA(false); return } } } setA(false); setT(`Pronto. ${novos} anúncios novos. Continua sozinha em segundo plano.`) }
  useEffect(() => { if (sozinho && !ja.current) { ja.current = true; window.history.replaceState(null, "", `/minerador?m=${id}`); void corre() } return () => { para.current = true } }, []) // eslint-disable-line
  return <div className="flex flex-wrap items-center gap-3"><Button onClick={() => { if (a) { para.current = true; setT("A parar depois desta volta…") } else void corre() }} variant={a ? "outline" : "default"}>{a ? <Square /> : <Pickaxe />}{a ? "Parar" : "Minerar agora"}</Button><span role="status" className="flex items-center gap-2 text-[15px]">{a ? <LoaderCircle className="size-4 animate-spin" /> : null}{t}</span></div>
}
