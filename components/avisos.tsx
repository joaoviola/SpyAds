"use client"
import { Bell, BellOff, BellRing, LoaderCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { CLASSES } from "@/lib/classes"
import { Button } from "./ui/button"
import { Label, NativeSelect } from "./ui/input"
import { pedir } from "./pedir"
type E = "" | "nao" | "ios" | "bloqueado" | "desligado" | "ligado"
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0))
const instalada = () => matchMedia("(display-mode: standalone)").matches || !!(navigator as any).standalone
async function estado(): Promise<E> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return /iPhone|iPad|iPod/.test(navigator.userAgent) && !instalada() ? "ios" : "nao"
  if (Notification.permission === "denied") return "bloqueado"
  const r = await navigator.serviceWorker.getRegistration(); return Notification.permission === "granted" && (await r?.pushManager.getSubscription()) ? "ligado" : "desligado"
}
/** Pede licença ao navegador e regista este aparelho. Tem de vir de um toque da pessoa. */
async function ligarAvisos(): Promise<void> {
  const e = await estado(); if (e === "ios") throw new Error("No iPhone, ponha primeiro o Farejo no ecrã principal (Partilhar, Adicionar ao ecrã principal) e abra-o a partir daí."); if (e === "nao") throw new Error("Este navegador não recebe avisos. Use o Chrome, o Edge, o Firefox ou o Safari.")
  if ((await Notification.requestPermission()) !== "granted") throw new Error("O navegador não deu licença. Abra o cadeado ao lado do endereço e permita as notificações.")
  await navigator.serviceWorker.register("/sw.js"); const r = await navigator.serviceWorker.ready, { chave } = await pedir("avisos", { acao: "chave" }), k = bytes(chave)
  let s = await r.pushManager.getSubscription(); const a = s?.options.applicationServerKey; if (s && a && String(new Uint8Array(a)) !== String(k)) { await s.unsubscribe(); s = null }
  s ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); const j = s.toJSON()
  await pedir("avisos", { acao: "ligar", endereco: s.endpoint, p256dh: j.keys!.p256dh, auth: j.keys!.auth, nome: /Android/.test(navigator.userAgent) ? "Android" : /iPhone|iPad/.test(navigator.userAgent) ? "iPhone" : "Computador" }); dispatchEvent(new Event("avisos-mudou"))
}
/** O estado deste aparelho, com um botão para ligar, desligar e experimentar. */
export function EsteAparelho() {
  const [e, setE] = useState<E>(""), [a, setA] = useState(false), [m, setM] = useState<{ t: string; mau?: boolean } | null>(null), ve = useCallback(() => { void estado().then(setE, () => setE("nao")) }, [])
  useEffect(() => { ve(); addEventListener("avisos-mudou", ve); return () => removeEventListener("avisos-mudou", ve) }, [ve])
  const faz = async (f: () => Promise<string>) => { setA(true); setM(null); try { setM({ t: await f() }) } catch (x) { setM({ t: (x as Error).message, mau: true }) } ve(); setA(false) }
  const desliga = async () => { const s = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription(); if (s) { await pedir("avisos", { acao: "desligar", endereco: s.endpoint }); await s.unsubscribe() } return "Este aparelho deixou de receber avisos." }
  const T: Record<E, string> = { "": "A ver este aparelho…", nao: "Este navegador não recebe avisos. Use o Chrome, o Edge, o Firefox ou o Safari.", ios: "No iPhone, ponha primeiro o Farejo no ecrã principal: Partilhar, Adicionar ao ecrã principal. Depois abra-o a partir daí e ligue os avisos.", bloqueado: "As notificações estão bloqueadas. Abra o cadeado ao lado do endereço, permita-as e volte aqui.", desligado: "Ligue para receber as ofertas neste aparelho, mesmo com o site fechado.", ligado: "Este aparelho recebe avisos, mesmo com o site fechado." }
  return <section aria-label="Avisos neste aparelho" className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5"><span className={`grid size-12 shrink-0 place-items-center rounded-full ${e === "ligado" ? "bg-verde/15 text-verde-letra" : "bg-secondary text-muted-foreground"}`}>{e === "ligado" ? <BellRing /> : <BellOff />}</span><div className="min-w-0 flex-1 basis-60"><h2 className="text-lg font-bold">{e === "ligado" ? "Avisos ligados" : "Avisos no telemóvel e no computador"}</h2><p className="text-muted-foreground">{T[e]}</p><p role="status" className={`text-[15px] empty:hidden ${m?.mau ? "font-medium text-destructive" : ""}`}>{m?.t}</p></div>
    <div className="flex flex-wrap gap-2">{e === "desligado" ? <Button disabled={a} onClick={() => faz(async () => { await ligarAvisos(); return "Ligado. Carregue em Experimentar para ver um." })}>{a ? <LoaderCircle className="animate-spin" /> : <Bell />}Ligar avisos</Button> : e === "ligado" ? <><Button variant="outline" disabled={a} onClick={() => faz(async () => { await pedir("avisos", { acao: "testar" }); return "Enviado. Deve aparecer dentro de segundos." })}>Experimentar</Button><Button variant="ghost" disabled={a} onClick={() => faz(desliga)}>Desligar</Button></> : null}</div></section>
}
interface Escolha { quando: string; horas: number; hora: number; nivel: number }
/** Quando avisar e a partir de que classificação. Serve para criar uma mina e para mudar uma que já existe. */
export function CamposAviso({ v }: { v?: Escolha }) {
  const [q, setQ] = useState(v?.quando ?? "")
  return <div className="grid gap-3 sm:grid-cols-3"><Label>Avisar-me<NativeSelect name="quando" value={q} onChange={(e) => setQ(e.target.value)}><option value="">Não avisar</option><option value="logo">Logo que encontrar</option><option value="horas">De tantas em tantas horas</option><option value="dia">Uma vez por dia</option></NativeSelect></Label>
    {q === "horas" ? <Label>De quanto em quanto<NativeSelect name="horas" defaultValue={String(v?.horas ?? 6)}>{[1, 2, 3, 6, 12, 24, 48].map((x) => <option key={x} value={x}>{x === 1 ? "1 hora" : `${x} horas`}</option>)}</NativeSelect></Label> : q === "dia" ? <Label>A que horas<NativeSelect name="hora" defaultValue={String(v?.hora ?? 8)}>{Array.from({ length: 24 }, (_, x) => <option key={x} value={x}>{x}h00</option>)}</NativeSelect></Label> : null}
    {q ? <Label>Só ofertas<NativeSelect name="nivel" defaultValue={String(v?.nivel ?? 4)}>{CLASSES.map((c, i) => <option key={c.id} value={i + 1}>{i === 5 ? c.nome : `${c.nome} para cima`} ({c.dias})</option>)}</NativeSelect></Label> : null}</div>
}
/** Guarda a escolha. Ligar o aparelho vem primeiro: o navegador só deixa pedir licença logo a seguir ao toque. */
export async function guardarAviso(id: string | (() => Promise<string>), d: Record<string, FormDataEntryValue>) { const quando = String(d.quando ?? ""); let e = ""; if (quando) try { await ligarAvisos() } catch (x) { e = (x as Error).message } const mina = typeof id === "string" ? id : await id(); await pedir("avisos", { acao: "mina", id: mina, quando, horas: d.horas ?? 6, hora: d.hora ?? 8, nivel: d.nivel ?? 4, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Luanda" }); return { mina, e } }
export function AvisoMina({ id, v }: { id: string; v: Escolha }) {
  const r = useRouter(), [a, setA] = useState(false), [m, setM] = useState<{ t: string; mau?: boolean } | null>(null)
  return <form key={`${v.quando}${v.horas}${v.hora}${v.nivel}`} className="grid gap-4 rounded-2xl border bg-card p-5" onSubmit={async (x) => { x.preventDefault(); const d = Object.fromEntries(new FormData(x.currentTarget)); setA(true); setM(null); try { const { e } = await guardarAviso(id, d); setM(e ? { t: `Guardado, mas este aparelho ainda não recebe avisos. ${e}`, mau: true } : { t: d.quando ? "Guardado. Vai ser avisado mesmo com o site fechado." : "Guardado. Esta mina não avisa." }); r.refresh() } catch (y) { setM({ t: (y as Error).message, mau: true }) } setA(false) }}><h2 className="flex items-center gap-2 text-lg font-bold"><Bell className="size-5" />Avisos desta mina</h2><CamposAviso v={v} /><div className="flex flex-wrap items-center gap-3"><Button disabled={a}>{a ? <LoaderCircle className="animate-spin" /> : null}Guardar</Button><span role="status" className={`text-[15px] ${m?.mau ? "font-medium text-destructive" : "text-muted-foreground"}`}>{m?.t}</span></div></form>
}
