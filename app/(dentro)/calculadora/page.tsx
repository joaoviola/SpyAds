import { Calculadora } from "@/components/formularios"
import { Topo } from "@/components/pagina"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Calculadora" }
export default async function P() { const eu = await minha(); return <><Topo t="Quanto posso pagar por uma venda?">Antes de copiar uma oferta, veja se ela dá lucro no seu mercado. Troque os números de exemplo pelos seus.</Topo><Calculadora /></> }
