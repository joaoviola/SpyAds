"use client"
import { Check, Smartphone } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "./ui/button"
type Pede = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const g = globalThis as unknown as { pedeInstalar?: Pede | null }
/** Regista o serviço que abre a aplicação sem internet e guarda o convite do navegador para instalar. */
export function Instalavel() {
  useEffect(() => { if ("serviceWorker" in navigator && location.protocol !== "http:" || location.hostname === "localhost") navigator.serviceWorker?.register("/sw.js").catch(() => {}); const f = (e: Event) => { e.preventDefault(); g.pedeInstalar = e as Pede; dispatchEvent(new Event("pode-instalar")) }; addEventListener("beforeinstallprompt", f); return () => removeEventListener("beforeinstallprompt", f) }, [])
  return null
}
export function BotaoInstalar() {
  const [s, setS] = useState<"" | "pode" | "ja" | "ios" | "mao">("")
  useEffect(() => { const v = () => setS(matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone ? "ja" : g.pedeInstalar ? "pode" : /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : "mao"); v(); const j = () => setS("ja"); addEventListener("pode-instalar", v); addEventListener("appinstalled", j); return () => { removeEventListener("pode-instalar", v); removeEventListener("appinstalled", j) } }, [])
  if (s === "ja") return <p className="flex items-center gap-2 text-lg font-semibold text-verde"><Check />Já está instalada neste aparelho.</p>
  if (s === "pode") return <Button type="button" size="lg" onClick={async () => { const p = g.pedeInstalar; if (!p) return; await p.prompt(); if ((await p.userChoice).outcome === "accepted") setS("ja"); g.pedeInstalar = null }}><Smartphone />Instalar neste aparelho</Button>
  if (s === "ios") return <ol className="grid list-decimal gap-2 pl-5"><li>Abra este site no Safari.</li><li>Toque em Partilhar, o quadrado com a seta para cima.</li><li>Escolha Adicionar ao ecrã principal e confirme.</li></ol>
  return <ol className="grid list-decimal gap-2 pl-5"><li>Abra o menu do navegador, os três pontos.</li><li>Escolha Instalar aplicação, ou Adicionar ao ecrã principal.</li><li>Confirme. O ícone aparece ao lado das outras aplicações.</li></ol>
}
