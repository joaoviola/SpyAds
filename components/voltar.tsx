"use client"
import { ArrowLeft } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
const NOMES: [string, string][] = [["/explorar", "a Explorar"], ["/minerador", "ao Minerador"], ["/top", "ao Top"], ["/operacoes", "a Mesma oferta"], ["/funil", "ao Funil"], ["/modelos", "às minhas páginas"], ["/guardados", "aos Guardados"], ["/vigias", "aos Alertas"], ["/relatorio", "ao Relatório"], ["/extensao", "à Extensão"], ["/anuncio", "ao anúncio anterior"], ["/passos", "aos próximos passos"], ["/contas", "às Contas"], ["/ligacoes", "às Ligações"], ["/sites", "aos Sites"], ["/ganchos", "aos Ganchos"], ["/diagnostico", "ao Diagnóstico"]]
const FORA = /^\/(entrar|instalar|convite|p|api)(\/|$)/, limpo = (u: string) => u.split("#")[0]
/** O navegador esconde o endereço dos passos quando a página se recarrega toda, por isso cada passo aponta o seu. */
const ondeFoi = (k: string) => { try { return sessionStorage.getItem("url:" + k) } catch { return null } }
const aponta = () => { const k = (window as any).navigation?.currentEntry?.key; if (k) try { sessionStorage.setItem("url:" + k, location.href) } catch { /* sem armazenamento, o botão só aparece quando o navegador diz o endereço */ } }
type Antes = { passos: number; url: URL } | null
/** A página anterior do Farejo, lida do histórico do navegador. Saltos dentro da mesma página não contam. */
function antes(): Antes {
  const n = (window as any).navigation; if (!n?.entries || !n.currentEntry) return null
  const l = n.entries() as { url: string | null; key: string }[], i = n.currentEntry.index as number, aqui = limpo(location.href)
  for (let j = i - 1; j >= 0; j--) { const u = l[j].url ?? ondeFoi(l[j].key); if (!u) return null; if (limpo(u) === aqui) continue; const x = new URL(u); return x.origin !== location.origin || FORA.test(x.pathname) ? null : { passos: j - i, url: x } }
  return null
}
const chave = () => "alt:" + ((window as any).navigation?.currentEntry?.key ?? location.href), guarda = (k: string, y: number) => { try { sessionStorage.setItem(k, String(Math.round(y))) } catch { /* sem armazenamento, volta-se ao topo */ } }, le = (k: string) => { try { return Number(sessionStorage.getItem(k)) || 0 } catch { return 0 } }
/** Leva a pessoa ao sítio onde estava, com os mesmos filtros, a mesma página e a mesma altura. */
export function Voltar() {
  const r = useRouter(), c = usePathname(), s = useSearchParams().toString(), [a, setA] = useState<Antes>(null), [pronto, setPronto] = useState(false)
  useEffect(() => { aponta(); setA(antes()); setPronto(true) }, [c, s])
  // Guarda a altura de cada passo e repõe-na ao voltar, mesmo que a lista demore a chegar.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>, atual = chave(), repor = 0
    const rola = () => { if (repor) return; clearTimeout(t); const k = atual, y = scrollY; t = setTimeout(() => { if (k === chave()) guarda(k, y) }, 120) }
    const sai = (e: MouseEvent) => { if ((e.target as HTMLElement).closest?.("a,button") && !repor) guarda(chave(), scrollY) }
    const para = () => { clearInterval(repor); repor = 0 }
    const volta = () => { para(); atual = chave(); const y = le(atual); if (!y) return; let n = 0; repor = window.setInterval(() => { if (Math.abs(scrollY - y) > 4 && document.documentElement.scrollHeight >= y + innerHeight * .5) scrollTo({ top: y, behavior: "instant" }); if (++n > 30 || (n > 6 && Math.abs(scrollY - y) <= 4)) para() }, 100) }
    const muda = () => { atual = chave() }, nav = (window as any).navigation
    const tipo = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type; if (tipo === "back_forward") volta()
    addEventListener("scroll", rola, { passive: true }); addEventListener("popstate", volta); document.addEventListener("click", sai, true); for (const e of ["wheel", "touchstart", "keydown"]) addEventListener(e, para, { passive: true }); nav?.addEventListener?.("currententrychange", muda)
    return () => { clearTimeout(t); para(); removeEventListener("scroll", rola); removeEventListener("popstate", volta); document.removeEventListener("click", sai, true); for (const e of ["wheel", "touchstart", "keydown"]) removeEventListener(e, para); nav?.removeEventListener?.("currententrychange", muda) }
  }, [])
  const mae = c.startsWith("/anuncio/") ? (c.endsWith("/modelar") ? c.slice(0, -8) : "/explorar") : ""
  // Só depois de a página acordar: quem clica muito depressa já pode estar noutra.
  if (!pronto || (!a && !mae)) return null
  const p = a?.url.pathname ?? mae, nome = p === c ? "" : p === "/" ? "ao Painel" : c.endsWith("/modelar") && p === mae ? "ao anúncio" : NOMES.find(([h]) => p === h || p.startsWith(h + "/"))?.[1] ?? ""
  return <div className="sem-papel pointer-events-none sticky top-[72px] z-30 mb-3"><button type="button" onClick={() => { const x = antes(); if (x) history.go(x.passos); else r.push(mae || "/explorar") }} className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full border bg-card px-4 text-[15px] font-bold shadow-md outline-none hover:border-primary hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"><ArrowLeft className="size-5" aria-hidden="true" />Voltar{nome ? ` ${nome}` : ""}</button></div>
}
