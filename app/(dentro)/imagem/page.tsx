import { PorImagem } from "@/components/por-imagem"
import { Topo } from "@/components/pagina"
import { ligadas } from "@/lib/fontes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Pesquisar por imagem" }
export default async function P() { const eu = await minha("pesquisar"); const { ia } = await ligadas(); return <><Topo t="Pesquisar por imagem">Ponha a imagem do anúncio ou do produto. Digo em que redes já foi vista{ia ? ", que produto é" : ""} e procuro mais.{ia ? "" : " Para reconhecer o produto sozinho, junte a chave de IA em Ligações."}</Topo><PorImagem ia={ia} /></> }
