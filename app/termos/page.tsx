import type { ReactNode } from "react"
import { Contacto } from "@/components/contacto"
import { Logo } from "@/components/marca"
import { lerMarca } from "@/lib/marca"
export const metadata = { title: "Termos de serviço" }
const B = ({ t, children }: { t: string; children: ReactNode }) => <section className="grid gap-2"><h2 className="text-xl font-bold">{t}</h2>{children}</section>
export default async function P() {
  const m = await lerMarca(), n = m.nome
  return <><header className="bg-primary px-5 py-4 text-primary-foreground"><Logo m={m} /></header><main className="mx-auto grid max-w-3xl gap-8 px-5 py-10"><h1 className="text-3xl font-bold tracking-tight">Termos de serviço do {n}</h1>
    <p>Última atualização: 28 de dezembro de 2026.</p>
    <B t="O que é"><p>O {n} mostra anúncios que o Facebook, o Instagram e o TikTok publicam nas suas bibliotecas de anúncios, para estudo de mercado. Não pertence à Meta nem ao TikTok, nem é patrocinado por eles.</p></B>
    <B t="Quem pode usar"><p>Só quem tiver uma conta aberta por quem gere o sistema. Cada pessoa guarda a sua palavra-passe e responde pelo que faz com a conta. Quem gere o sistema pode limitar, suspender ou eliminar contas.</p></B>
    <B t="O que se pode fazer"><p>Pesquisar, guardar e comparar anúncios públicos, e estudar a estrutura de uma oferta para criar a sua.</p></B>
    <B t="O que não se pode fazer"><p>Copiar textos, imagens, vídeos ou marcas de outros como se fossem seus, enganar compradores, enviar mensagens não pedidas a quem anuncia, tentar entrar em contas alheias ou sobrecarregar o serviço.</p></B>
    <B t="De quem são os anúncios"><p>Os anúncios, as marcas e as páginas são dos seus autores. O {n} mostra-os para consulta e indica de onde vêm.</p></B>
    <B t="Os números"><p>Os números vêm das redes. A classificação é feita pelos dias que o anúncio está no ar e não prova vendas nem lucro. As decisões de investimento são de quem as toma.</p></B>
    <B t="Disponibilidade"><p>O serviço depende das redes e pode falhar ou mudar quando elas mudam. É fornecido como está.</p></B>
    <B t="Contacto"><p>Fale com <Contacto />.</p></B></main></>
}
