import { Grelha } from "@/components/anuncio"
import { Vistas, VistasRede } from "@/components/barras"
import { Paginas, Vazio, limpo } from "@/components/pagina"
import { contarRedes, procurar } from "@/lib/ads"
import { Encher } from "@/components/encher"
import { ler, q } from "@/lib/db"
import { ligadas } from "@/lib/fontes"
import type { Procura } from "@/lib/filtro"
import { PADRAO, REGIOES, nomePais } from "@/lib/regioes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Top da semana" }
const MERCADOS = ["latam", "norte", "europa", "africa", "asia"]
const REDES: [string, string][] = [["meta", "Todos"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]]
/** As ofertas que mais escalam, por ordem. A mesma oferta só entra uma vez, com o anúncio mais forte. */
export default async function Top({ searchParams }: { searchParams: Promise<Procura> }) {
  const eu = await minha(), p = limpo(await searchParams), locais = await ler<string[]>("paises_locais", PADRAO), rede = REDES.some((r) => r[0] === p.rede) ? p.rede! : "meta", onde = p.onde || "global"
  const paises = onde === "global" ? undefined : REGIOES.find((r) => r.id === onde)?.paises ?? (/^[A-Z]{2}$/.test(onde) ? [onde] : undefined), base = { paises, estado: "ativos", vistoDias: 14, unicos: true, semBloqueados: true, tambem: true }, [{ ads }, nr] = await Promise.all([procurar({ ...base, rede, por: 300 }, eu.id), contarRedes(base, eu.id, ["meta", "facebook", "instagram", "tiktok"])])
  const volta = Object.fromEntries(Object.entries({ rede, onde: p.onde ?? "" }).filter((x) => x[1])), L = await ligadas(), nt = (await q("select count(*)::int as n from ads where rede = 'tiktok'"))[0].n, vistos = new Set<string>(), l = ads.filter((a) => { const k = a.oferta || a.id, d = `${a.rede}:${a.anunciante_id || a.id}`; return vistos.has(k) || vistos.has(d) ? false : (vistos.add(k), vistos.add(d), true) }).slice(0, 100), pg = Math.min(Math.max(1, Number(p.pagina) || 1), Math.max(1, Math.ceil(l.length / 20))), vez = l.slice((pg - 1) * 20, pg * 20), h = (x: Record<string, string>) => `/top?${new URLSearchParams(Object.entries({ rede, onde: p.onde ?? "", ...x }).filter((y) => y[1]))}`
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-5"><div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Top da semana</h1><p className="mt-1 text-muted-foreground">Os anúncios que continuam no ar há mais tempo, uma vez por oferta. Vistos nas últimas duas semanas.</p></div>
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3"><VistasRede atual={rede} n={nr.junto} l={REDES.map(([k, t]) => [k, t, h({ rede: k })])} /><div className="flex flex-wrap items-center gap-2"><span className="text-[15px] text-muted-foreground">Mercado</span><Vistas rotulo="Mercado" atual={onde} l={[["global", "Todos", h({ onde: "" })], ...locais.map((c) => [c, nomePais(c), h({ onde: c })] as [string, string, string]), ...MERCADOS.map((k) => [k, REGIOES.find((r) => r.id === k)!.nome, h({ onde: k })] as [string, string, string])]} /></div></div>
    {eu.papel === "dono" && L.tiktok && nt < 200 && (onde === "global" || rede === "tiktok") ? <Encher tem={nt} /> : null}{l.length ? <><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-muted-foreground"><b className="text-foreground">{l.length}</b> {l.length === 1 ? "oferta" : "ofertas"}. A mostrar da {(pg - 1) * 20 + 1}.ª à {(pg - 1) * 20 + vez.length}.ª</p><Paginas cima total={l.length} por={20} atual={pg} base="/top" p={volta} /></div><Grelha ads={vez} lugares desde={(pg - 1) * 20 + 1} /><Paginas total={l.length} por={20} atual={pg} base="/top" p={volta} /></> : <Vazio t="Ainda não há top para este mercado" ir="/explorar" botao="Explorar anúncios">{!L.mundial && !L.meta && rede !== "tiktok" ? "Só há anúncios de Angola, do Brasil e de Moçambique depois de ligar uma fonte do Facebook e do Instagram, ou de usar a extensão. No TikTok, esses países vêm do Creative Center." : "O top faz-se com os anúncios vistos nos últimos 14 dias. Pesquise neste mercado e ele enche-se."}</Vazio>}</div>
}
