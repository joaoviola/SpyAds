import { Grelha } from "@/components/anuncio"
import { Vistas } from "@/components/barras"
import { Vazio, limpo } from "@/components/pagina"
import { procurar } from "@/lib/ads"
import { ler } from "@/lib/db"
import type { Procura } from "@/lib/filtro"
import { PADRAO, REGIOES, nomePais } from "@/lib/regioes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Top da semana" }
const REDES: [string, string][] = [["", "Tudo"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]]
/** As ofertas que mais escalam, por ordem. A mesma oferta só entra uma vez, com o anúncio mais forte. */
export default async function Top({ searchParams }: { searchParams: Promise<Procura> }) {
  const eu = await minha(), p = limpo(await searchParams), locais = await ler<string[]>("paises_locais", PADRAO), rede = REDES.some((r) => r[0] === p.rede) ? p.rede ?? "" : "", onde = p.onde || (rede === "tiktok" ? "gringa" : locais[0])
  const paises = rede === "tiktok" || onde === "global" ? undefined : onde === "gringa" ? REGIOES.find((r) => r.id === "internacional")!.paises : [onde], { ads } = await procurar({ paises, rede, estado: "ativos", vistoDias: 14, minPontos: 45, unicos: true, semBloqueados: true, por: 200 }, eu.id)
  const vistos = new Set<string>(), l = ads.filter((a) => { const k = a.oferta || a.id; return vistos.has(k) ? false : (vistos.add(k), true) }).slice(0, 50), h = (x: Record<string, string>) => `/top?${new URLSearchParams(Object.entries({ rede, onde: p.onde ?? "", ...x }).filter((y) => y[1]))}`
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-5"><div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Top da semana</h1><p className="mt-1 text-muted-foreground">As ofertas que mais estão a escalar, da mais forte para a menos forte.</p></div>
    <div className="flex flex-wrap gap-3">{rede === "tiktok" ? null : <Vistas rotulo="Mercado" atual={onde} l={[...locais.map((c) => [c, nomePais(c), h({ onde: c })] as [string, string, string]), ["gringa", "Gringa", h({ onde: "gringa" })], ["global", "Global", h({ onde: "global" })]]} />}<Vistas rotulo="Rede" atual={rede} l={REDES.map(([k, t]) => [k, t, h({ rede: k })])} /></div>
    {l.length ? <Grelha ads={l} lugares /> : <Vazio t="Ainda não há top para este mercado" ir="/explorar" botao="Explorar anúncios">O top faz-se com os anúncios vistos nos últimos 14 dias. Pesquise neste mercado e ele enche-se.</Vazio>}</div>
}
