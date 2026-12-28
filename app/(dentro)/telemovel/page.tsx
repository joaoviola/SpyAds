import { EsteAparelho } from "@/components/avisos"
import { BotaoInstalar } from "@/components/telemovel"
import { Topo } from "@/components/pagina"
import { resumo } from "@/lib/cofre"
import { lerMarca } from "@/lib/marca"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Pôr no telemóvel" }
export default async function P() { await minha(); const m = await lerMarca(); return <><Topo t="Pôr no telemóvel">Fica com ícone próprio e abre em ecrã inteiro, como as outras aplicações. Não passa por nenhuma loja.</Topo><div className="grid gap-8 lg:grid-cols-2"><section className="grid content-start gap-5 rounded-2xl border bg-card p-6"><img src={`/icone/192.png?v=${resumo(m.cor + m.logo).slice(0, 8)}`} width={96} height={96} alt={`Ícone de ${m.nome}`} /><BotaoInstalar /></section><section className="grid content-start gap-3"><h2 className="text-xl font-bold">Partilhar para aqui</h2><p className="text-muted-foreground">No Android, depois de instalada, viu um anúncio ou uma página no Facebook? Toque em Partilhar e escolha {m.nome}. A pesquisa faz-se logo com esse link.</p><p className="text-muted-foreground">O iPhone não deixa as aplicações deste tipo receber partilhas: copie o link e cole-o na pesquisa.</p></section><div className="lg:col-span-2"><EsteAparelho /></div></div></> }
