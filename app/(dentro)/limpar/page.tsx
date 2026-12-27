import { Limpador } from "@/components/limpador"
import { Topo } from "@/components/pagina"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Limpar metadados" }
export default async function P() { await minha(); return <><Topo t="Limpar os metadados das suas imagens">Antes de publicar uma foto sua, tire os dados escondidos que ela carrega: onde foi tirada (GPS), com que telemóvel ou câmara, a data e o nome do autor. Faz-se tudo aqui no seu aparelho; nada é enviado para o sistema.</Topo><Limpador /></>
}
