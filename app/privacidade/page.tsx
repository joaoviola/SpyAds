import type { ReactNode } from "react"
import { Logo } from "@/components/marca"
import { lerMarca } from "@/lib/marca"
export const metadata = { title: "Privacidade" }
const B = ({ t, children }: { t: string; children: ReactNode }) => <section className="grid gap-2"><h2 className="text-xl font-bold">{t}</h2>{children}</section>
/** Pública: é a página que a loja do Chrome pede. */
export default async function P() {
  const m = await lerMarca(), n = m.nome
  return <><header className="bg-primary px-5 py-4 text-primary-foreground"><Logo m={m} /></header><main className="mx-auto grid max-w-3xl gap-8 px-5 py-10"><h1 className="text-3xl font-bold tracking-tight">Privacidade do {n} e da sua extensão</h1>
    <B t="O que a extensão lê"><p>Os anúncios que lhe aparecem na Biblioteca de Anúncios da Meta, na do TikTok e, quando os tem abertos, no Facebook e no Marketplace: nome da página, texto, imagem ou vídeo, ligação e datas. No feed, reconhece as publicações normais só para as esconder quando você pede para ver só anúncios. Não as guarda nem as envia.</p><p>A página que tiver aberta só é lida quando carrega em Trazer para o editor.</p></B>
    <B t="O que se guarda, e onde"><p>Os anúncios que guarda, os do Marketplace que a extensão aponta, e todos os que vir se ligar essa opção, vão para a sua conta neste site. No seu navegador ficam o código que liga a extensão à conta e as suas escolhas.</p><p>Para proteger as contas, o site guarda também os endereços de rede de quem o visita e o que tentou abrir, durante um tempo limitado.</p></B>
    <B t="O que nunca se faz"><p>A extensão não pede nem vê a sua palavra-passe do Facebook ou do TikTok. Não lê mensagens, não publica, não carrega em nada por si. Os dados não se vendem, não servem para publicidade nem para avaliar crédito, e só passam por outras empresas para o serviço funcionar: o alojamento, a base de dados e, se o dono as ligar, as fontes de anúncios e a inteligência artificial.</p></B>
    <B t="Apagar"><p>Em Extensão, no site, desliga qualquer navegador: deixa de poder enviar o que quer que seja nesse instante. Quem gere o sistema pode apagar a conta e tudo o que é só dela. Desinstalar a extensão apaga o que estava no navegador.</p></B>
    <B t="A ligação à Meta"><p>Se quem gere o sistema ligar a sua conta da Meta, o acesso fica cifrado e serve só para ler a Biblioteca de Anúncios, que é pública. Não se leem amigos, mensagens nem publicações, e nada se publica em nome de ninguém. Veja <a className="font-semibold text-primary underline" href="/eliminar-dados">como eliminar os seus dados</a> e os <a className="font-semibold text-primary underline" href="/termos">termos de serviço</a>.</p></B>
    <B t="Regras da loja do Chrome"><p>O uso da informação recebida das interfaces do Chrome segue a política de dados dos utilizadores da Chrome Web Store, incluindo os requisitos de uso limitado.</p><p lang="en">{n}&apos;s use of information received from Chrome APIs adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements.</p></B></main></>
}
