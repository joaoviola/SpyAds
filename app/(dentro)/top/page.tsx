import { Grelha } from "@/components/anuncio"
import { Vistas } from "@/components/barras"
import { Vazio, limpo } from "@/components/pagina"
import { procurar } from "@/lib/ads"
import { Encher } from "@/components/encher"
import { ler, q } from "@/lib/db"
import { ligadas } from "@/lib/fontes"
import type { Procura } from "@/lib/filtro"
import { PADRAO, REGIOES, nomePais } from "@/lib/regioes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Top da semana" }
const REDES: [string, string][] = [["", "Tudo"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]]
/** As ofertas que mais escalam, por ordem. A mesma oferta só entra uma vez, com o anúncio mais forte. */
export default async function Top({ searchParams }: { searchParams: Promise<Procura> }) {
  const eu = await minha(), p = limpo(await searchParams), locais = await ler<string[]>("paises_locais", PADRAO), rede = REDES.some((r) => r[0] === p.rede) ? p.rede ?? "" : "", onde = p.onde || "global"
  const paises = rede === "tiktok" || onde === "global" ? undefined : onde === "gringa" ? REGIOES.find((r) => r.id === "internacional")!.paises : [onde], { ads } = await procurar({ paises, rede, estado: "ativos", vistoDias: 14, minPontos: 45, unicos: true, semBloqueados: true, por: 200 }, eu.id)
  const L = await ligadas(), nt = (await q("select count(*)::int as n from ads where rede = 'tiktok'"))[0].n, vistos = new Set<string>(), l = ads.filter((a) => { const k = a.oferta || a.id, d = `${a.rede}:${a.anunciante_id || a.id}`; return vistos.has(k) || vistos.has(d) ? false : (vistos.add(k), vistos.add(d), true) }).slice(0, 50), h = (x: Record<string, string>) => `/top?${new URLSearchParams(Object.entries({ rede, onde: p.onde ?? "", ...x }).filter((y) => y[1]))}`
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-5"><div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Top da semana</h1><p className="mt-1 text-muted-foreground">As ofertas que mais estão a escalar, da mais forte para a menos forte.</p></div>
    <div className="flex flex-wrap gap-3">{rede === "tiktok" ? null : <Vistas rotulo="Mercado" atual={onde} l={[["global", "Todos", h({ onde: "" })], ...locais.map((c) => [c, nomePais(c), h({ onde: c })] as [string, string, string]), ["gringa", "Gringa", h({ onde: "gringa" })]]} />}<Vistas rotulo="Rede" atual={rede} l={REDES.map(([k, t]) => [k, t, h({ rede: k })])} /></div>
    {eu.papel === "dono" && L.tiktok && nt < 60 && (onde === "global" || rede === "tiktok") ? <Encher tem={nt} /> : null}{l.length ? <><p className="text-muted-foreground"><b className="text-foreground">{l.length}</b> {l.length === 1 ? "oferta" : "ofertas"}, da 1.ª à {l.length}.ª</p><Grelha ads={l} lugares /></> : <Vazio t="Ainda não há top para este mercado" ir="/explorar" botao="Explorar anúncios">{!L.mundial && !L.meta && rede !== "tiktok" ? "Só há anúncios de Angola, do Brasil e de Moçambique depois de ligar uma fonte do Facebook e do Instagram, ou de usar a extensão. O TikTok não publica esses países." : "O top faz-se com os anúncios vistos nos últimos 14 dias. Pesquise neste mercado e ele enche-se."}</Vazio>}</div>
}
