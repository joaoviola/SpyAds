import type { ReactNode } from "react"
import { Contacto } from "@/components/contacto"
import { Logo } from "@/components/marca"
import { lerMarca } from "@/lib/marca"
export const metadata = { title: "Eliminar os meus dados" }
const B = ({ t, children }: { t: string; children: ReactNode }) => <section className="grid gap-2"><h2 className="text-xl font-bold">{t}</h2>{children}</section>
export default async function P() {
  const m = await lerMarca(), n = m.nome
  return <><header className="bg-primary px-5 py-4 text-primary-foreground"><Logo m={m} /></header><main className="mx-auto grid max-w-3xl gap-8 px-5 py-10"><h1 className="text-3xl font-bold tracking-tight">Como eliminar os seus dados do {n}</h1>
    <B t="Se tem conta"><ol className="grid list-decimal gap-2 pl-5"><li>Peça a eliminação a <Contacto />, e diga qual é o e-mail da conta.</li><li>A conta fecha-se e deixa de abrir no site e na extensão.</li><li>Ao fim de 30 dias, ou logo, se o pedir, apagam-se de vez o nome, o e-mail, os anúncios guardados, os alertas, as minas e as páginas que criou.</li></ol></B>
    <B t="Se ligou o Facebook"><p>O {n} só usa o acesso da Meta para ler a Biblioteca de Anúncios. Para o retirar, abra o Facebook em Definições, Aplicações e sites, escolha {n} e carregue em Remover. Quem gere o sistema também o pode apagar em Ligações: a chave desaparece nesse instante.</p></B>
    <B t="A extensão"><p>Em Extensão, no site, desligue o navegador. Desinstalar a extensão apaga o que estava no navegador.</p></B>
    <B t="O que pode ficar"><p>Os anúncios públicos ficam na biblioteca, porque não são dados da sua conta. Os registos de segurança apagam-se sozinhos ao fim de um tempo limitado.</p></B></main></>
}
