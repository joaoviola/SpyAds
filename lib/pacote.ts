import "server-only"
import pecas from "./pacote.json"
import { icone } from "./icone"
import type { Marca } from "./marca"
import { letraClara } from "./paletas"
import { zip } from "./zip"
/** A extensão, já com a marca do dono e ligada a este site. "loja" é a que se envia ao Chrome: sem pasta por fora, sem autorizações que não use, com a margem que a loja pede no ícone. */
export async function pacote(m: Marca, casa: string, loja: boolean): Promise<Buffer> {
  const cor = letraClara(m.cor), u = new URL(casa), local = u.hostname === "localhost" || u.hostname === "127.0.0.1", l: { nome: string; dados: Buffer }[] = []
  for (const [nome, b64] of Object.entries(pecas as Record<string, string>)) {
    let d = Buffer.from(b64, "base64")
    if (nome === "icones/128.png") d = await icone(m, 128, loja ? "loja" : "app") as Buffer<ArrayBuffer>
    else if (/^icones\/\d+\.png$/.test(nome)) d = await icone(m, parseInt(nome.slice(7), 10), "app") as Buffer<ArrayBuffer>
    else if (nome === "casa.js") d = Buffer.from(`globalThis.FAREJO_CASA = ${JSON.stringify(u.origin)}\n`)
    else if (nome === "manifest.json") {
      const x = JSON.parse(d.toString("utf8")); x.name = `${m.nome}: anúncios vencedores`; x.short_name = m.nome; x.action.default_title = m.nome
      x.host_permissions.push(local ? `${u.protocol}//${u.hostname}/*` : `${u.origin}/*`); delete x.optional_host_permissions
      if (loja) x.homepage_url = `${u.origin}/privacidade`
      d = Buffer.from(JSON.stringify(x, null, 2))
    } else if (/\.(js|css|html)$/.test(nome)) d = Buffer.from(d.toString("utf8").replaceAll("#1d3bd1", cor).replace("<title>Farejo</title>", () => `<title>${m.nome.replace(/[<>&]/g, "")}</title>`).replace("<header>Farejo</header>", () => `<header>${m.nome.replace(/[<>&]/g, "")}</header>`))
    l.push({ nome: loja ? nome : `extensao/${nome}`, dados: d })
  }
  return zip(l)
}
