import { Bell, Globe, LayoutTemplate, Route, ShieldAlert, Timer } from "lucide-react"
import { CLASSES } from "@/lib/classes"
import type { Marca } from "@/lib/marca"
import { Logo } from "./marca"
const FAZ: [any, string, string][] = [
  [Timer, "Veja quem dura", "Cada anúncio mostra há quantos dias corre e em que nível está."],
  [Route, "Siga o caminho até ao pagamento", "Da ligação do anúncio à página de venda, ao pagamento e às ofertas que vêm a seguir."],
  [ShieldAlert, "Descubra quem esconde a página", "O detector abre a oferta como cliente e como quem verifica, e mostra se são diferentes."],
  [Globe, "Escolha o mercado", "Facebook, Instagram e TikTok, por país, tipo de oferta e plataforma de venda."],
  [LayoutTemplate, "Refaça à sua maneira", "Traga a página para o editor e escreva-a com a sua marca e o seu produto."],
  [Bell, "Saiba primeiro", "Siga uma página, um site ou uma palavra, e seja avisado quando sair um anúncio novo."],
]
const COR: Record<string, string> = { teste: "#5b606c", observacao: "#f0b429", promissor: "#15803d", validado: "#1d4ed8", vencedor: "#d92d0a", altamente: "#8f1010" }
/** O que o sistema faz, para quem chega à porta. Só promete o que existe lá dentro. */
export function PainelEntrada({ m, children }: { m: Marca; children: React.ReactNode }) {
  return <main className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
    <section className="grid content-start gap-7 bg-primary px-6 pt-6 pb-7 text-primary-foreground lg:gap-9 lg:px-14 lg:pt-12 lg:pb-12"><Logo m={m} grande /><div className="max-w-xl"><h1 className="text-3xl leading-[1.08] font-bold tracking-tight text-balance lg:text-5xl">{m.frase}</h1><p className="mt-3 text-[17px] leading-relaxed opacity-90 lg:mt-5 lg:text-lg">Antes de gastar em publicidade, veja o que os seus concorrentes mantêm no ar, há quanto tempo e para onde levam o cliente.</p></div><div className="hidden lg:block"><Funcoes /></div></section>
    <section className="grid content-start gap-10 px-6 py-8 lg:content-center lg:px-14"><div className="mx-auto w-full max-w-sm">{children}</div><div className="mx-auto w-full max-w-xl lg:hidden"><Funcoes /></div></section>
  </main>
}
const Funcoes = () => <div className="grid gap-8"><ul className="grid max-w-2xl gap-x-8 gap-y-5 sm:grid-cols-2">{FAZ.map(([I, t, d]) => <li key={t} className="flex gap-3"><I className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><div><h2 className="leading-tight font-bold">{t}</h2><p className="mt-1 text-[15px] leading-snug opacity-85">{d}</p></div></li>)}</ul>
  <div className="max-w-2xl"><h2 className="font-bold">Seis níveis, pelo tempo no ar</h2><ol className="mt-3 grid grid-cols-6 gap-1">{CLASSES.map((c, i) => <li key={c.id} className="grid content-end gap-1.5"><span className="rounded-md border border-white/40" style={{ background: COR[c.id], height: 14 + i * 9 }} /><span className="text-[13px] leading-tight font-semibold max-sm:text-[12px]">{c.nome}</span><span className="text-[13px] leading-tight opacity-80 max-sm:text-[12px]">{c.max === Infinity ? "180+ dias" : `até ${c.max} dias`}</span></li>)}</ol><p className="mt-4 text-[15px] leading-snug opacity-85">Os números vêm das próprias redes. O que elas não publicam aparece como não disponibilizado, nunca inventado.</p></div></div>
