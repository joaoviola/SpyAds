import { Search } from "lucide-react"
import { Topo } from "@/components/pagina"
import { Percurso } from "@/components/versoes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Funil e detector de cloaker" }
export default async function P({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await minha("funil"); const s = (await searchParams).url, cru = typeof s === "string" ? s.trim().slice(0, 1500) : "", url = cru && !/^https?:\/\//i.test(cru) ? `https://${cru}` : cru
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-8"><Topo t="Funil e detector de cloaker">Cole o link de qualquer oferta. Abro-a duas vezes, como quem verifica anúncios e como um cliente no telemóvel, comparo, e sigo o funil até ao pagamento.</Topo>
    <form className="flex max-w-3xl flex-wrap gap-2 sm:flex-nowrap"><Input name="url" type="text" inputMode="url" defaultValue={cru} required placeholder="https://a-oferta.com" aria-label="Link da oferta" autoCapitalize="none" spellCheck={false} /><Button size="lg"><Search />Seguir o link</Button></form>
    {url ? <Percurso key={url} url={url} nome="Oferta" /> : <ul className="grid gap-4 md:grid-cols-3">{[["Descobre o cloaker", "Se mostrarem uma página à rede e outra aos clientes, vê as duas, lado a lado."], ["Mostra o funil inteiro", "Desvios, página de venda, quiz, pagamento, oferta extra e obrigado, por ordem e com todos os links."], ["Diz por onde cobram", "Hotmart, Kiwify, Stripe, Dodo Payments e outras, mesmo que o site seja um lovable.app."]].map(([t, d]) => <li key={t} className="rounded-2xl border bg-card p-5"><b className="block text-lg">{t}</b><span className="text-muted-foreground">{d}</span></li>)}</ul>}</div>
}
