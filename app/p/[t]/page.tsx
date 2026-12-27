import { notFound } from "next/navigation"
import { Capa, Selo, dias, num, redes } from "@/components/anuncio"
import { Logo } from "@/components/marca"
import { umAd } from "@/lib/ads"
import { analisar } from "@/lib/analise"
import { resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
export const metadata = { title: "Anúncio partilhado" }
export default async function P({ params }: { params: Promise<{ t: string }> }) {
  const { t } = await params, s = (await q("select ad, nota, expira from partilhas where chave = $1 and expira > now()", [resumo(t)]))[0], a = s && (await umAd(s.ad)); if (!a) notFound()
  const x = analisar(a)
  return <><header className="bg-primary px-5 py-4 text-primary-foreground"><Logo m={await lerMarca()} /></header><main className="mx-auto grid max-w-5xl gap-8 px-5 py-8 md:grid-cols-[20rem_1fr]"><Capa a={a} src={`/p/${t}/imagem`} className="aspect-[4/5] rounded-xl border" /><div className="grid content-start gap-4"><div><Selo p={a.pontos} /></div><h1 className="text-3xl font-bold">{a.anunciante}</h1>{s.nota ? <p className="rounded-xl bg-muted p-4 whitespace-pre-wrap">{s.nota}</p> : null}<p>{a.ativo ? "No ar há" : "Correu"} {dias(a.dias)} · {a.versoes} {a.versoes === 1 ? "versão" : "versões"}{a.total ? ` · ${num(a.total)} anúncios desta página` : ""} · {redes(a.plataformas).join(", ")}</p>{a.titulo ? <p className="font-bold">{a.titulo}</p> : null}<p className="whitespace-pre-wrap">{a.texto}</p><h2 className="text-xl font-bold">Recomendações</h2><ul className="grid list-disc gap-2 pl-5">{x.dicas.map((d) => <li key={d}>{d}</li>)}</ul><p><a className="font-semibold text-primary underline" href={a.biblioteca} target="_blank" rel="noreferrer">Ver na biblioteca oficial</a></p><p className="text-sm text-muted-foreground">A força é uma estimativa. Esta ligação acaba a {new Date(s.expira).toLocaleDateString("pt-PT")}.</p></div></main></>
}
