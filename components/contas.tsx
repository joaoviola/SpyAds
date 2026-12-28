"use client"
import { KeyRound, Pencil, UserPlus } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { LIMITES, PERMISSOES, TODAS, type Limite, type Limites, type Permissao } from "@/lib/permissoes"
import { Button } from "./ui/button"
import { Copiar } from "./detalhe"
import { Dialog, DialogContent } from "./ui/dialog"
import { Input, Label } from "./ui/input"
import { pedir } from "./pedir"
export interface ContaVista { id: string; nome: string; email: string; permissoes: Permissao[]; limites: Limites }
/** A ligação aparece uma só vez: no sistema fica só a impressão digital dela. */
const Ligacao = ({ c, nome }: { c: string; nome: string }) => { const u = `${location.origin}${c}`; return <div className="grid gap-3 rounded-xl bg-secondary p-4"><p><b>Mande esta ligação a {nome}.</b> Serve uma vez, durante três dias, para a pessoa escolher a palavra-passe. Não volta a aparecer.</p><code className="break-all">{u}</code><div><Copiar t={u}>Copiar ligação</Copiar></div></div> }
/** Abre ou muda uma conta, com o que ela pode fazer e quanto por dia. */
export function FormConta({ c }: { c?: ContaVista }) {
  const r = useRouter(), [a, setA] = useState(false), [ps, setPs] = useState<Permissao[]>(c?.permissoes ?? TODAS), [e, setE] = useState(""), [vai, setVai] = useState(false), [lig, setLig] = useState<{ c: string; n: string } | null>(null)
  const fecha = () => { setA(false); setLig(null); setE("") }
  return <><Button size={c ? "sm" : undefined} variant={c ? "outline" : "default"} onClick={() => { setPs(c?.permissoes ?? TODAS); setA(true) }}>{c ? <><Pencil />Editar</> : <><UserPlus />Abrir conta</>}</Button>
    <Dialog open={a} onOpenChange={(x) => (x ? setA(true) : fecha())}><DialogContent lado="direita" title={c ? `Conta de ${c.nome}` : "Abrir conta"}>{lig ? <div className="grid gap-4"><Ligacao c={lig.c} nome={lig.n} /><Button onClick={fecha}>Já copiei</Button></div> : <form className="grid gap-6" onSubmit={async (ev) => {
      ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.currentTarget)) as Record<string, string>; setVai(true); setE("")
      try { const j = await pedir("contas", { acao: c ? "editar" : "criar", id: c?.id, nome: d.nome, email: d.email, permissoes: ps, limites: Object.fromEntries(Object.keys(LIMITES).map((k) => [k, d[`l_${k}`] ?? ""])) }); r.refresh(); if (j.caminho) setLig({ c: j.caminho, n: d.nome }); else fecha() } catch (x) { setE((x as Error).message) } setVai(false) }}>
      <div className="grid gap-3"><Label>Nome<Input name="nome" required minLength={2} maxLength={60} defaultValue={c?.nome} autoComplete="off" /></Label><Label>E-mail<Input name="email" type="email" required maxLength={200} defaultValue={c?.email} autoCapitalize="none" autoComplete="off" /></Label></div>
      <fieldset className="grid gap-1"><legend className="mb-1 flex w-full items-center justify-between font-bold">O que pode fazer<button type="button" className="min-h-9 rounded px-2 text-[15px] font-semibold text-primary underline" onClick={() => setPs(ps.length === TODAS.length ? [] : TODAS)}>{ps.length === TODAS.length ? "Tirar tudo" : "Dar tudo"}</button></legend>{TODAS.map((k) => <label key={k} className="flex min-h-12 cursor-pointer items-center justify-between gap-4 border-b py-2"><span><b className="block text-[15px]">{PERMISSOES[k][0]}</b><span className="text-[15px] text-muted-foreground">{PERMISSOES[k][1]}</span></span><input type="checkbox" checked={ps.includes(k)} onChange={(x) => setPs(x.target.checked ? [...ps, k] : ps.filter((y) => y !== k))} className="size-5 shrink-0 accent-[var(--primary)]" /></label>)}</fieldset>
      <fieldset className="grid gap-3"><legend className="mb-1 font-bold">Limites por dia</legend><p className="-mt-1 text-[15px] text-muted-foreground">Vazio: sem limite próprio. Zero: nenhuma.</p>{(Object.keys(LIMITES) as Limite[]).map((k) => <label key={k} className="flex items-center justify-between gap-4"><span><b className="block text-[15px]">{LIMITES[k][0]}</b><span className="text-[15px] text-muted-foreground">{LIMITES[k][1]}</span></span><Input name={`l_${k}`} type="number" min={0} max={100000} inputMode="numeric" defaultValue={c?.limites?.[k] ?? ""} className="w-24 shrink-0" /></label>)}</fieldset>
      <p role="alert" className="font-medium text-destructive empty:hidden">{e}</p><Button size="lg" disabled={vai}>{vai ? "Um momento…" : c ? "Guardar" : "Abrir conta e criar a ligação"}</Button></form>}</DialogContent></Dialog></>
}
/** Recuperar a palavra-passe: a pessoa escolhe outra, e o dono nunca a vê. */
export function Recuperar({ id, nome, aberta }: { id: string; nome: string; aberta: boolean }) {
  const [c, setC] = useState(""), [e, setE] = useState(""), [a, setA] = useState(false)
  return <><Button size="sm" variant="outline" onClick={() => setA(true)}><KeyRound />{aberta ? "Recuperar palavra-passe" : "Novo convite"}</Button><Dialog open={a} onOpenChange={(x) => { setA(x); if (!x) { setC(""); setE("") } }}><DialogContent title={aberta ? "Recuperar palavra-passe" : "Novo convite"}>{c ? <Ligacao c={c} nome={nome} /> : <div className="grid gap-4"><p>{aberta ? `Cria uma ligação para ${nome} escolher outra palavra-passe. Quando a usar, sai de todos os aparelhos e o código do telemóvel desliga-se. Até lá, a palavra-passe atual continua a servir.` : `A ligação anterior deixa de servir e ${nome} recebe outra.`}</p><p role="alert" className="font-medium text-destructive empty:hidden">{e}</p><div><Button onClick={() => pedir("contas", { acao: "convite", id }).then((j) => setC(j.caminho), (x) => setE(x.message))}>Criar ligação</Button></div></div>}</DialogContent></Dialog></>
}
