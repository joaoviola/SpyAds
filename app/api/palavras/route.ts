import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
export const POST = rota(z.object({ acao: z.enum(["listar", "juntar", "tirar"]), termo: z.string().trim().max(60).default("") }), async (d, _req, eu) => {
  if (d.acao === "listar") return { palavras: (await q("select termo from palavras where conta = $1 order by em desc", [eu.id])).map((x) => x.termo) }
  if (d.termo.length < 2) throw new Aviso("Escreva pelo menos duas letras.")
  if (d.acao === "tirar") { await q("delete from palavras where conta = $1 and termo = $2", [eu.id, d.termo]); return {} }
  if ((await q("select count(*)::int as n from palavras where conta = $1", [eu.id]))[0].n >= 200) throw new Aviso("Já tem 200 palavras. Tire alguma primeiro.")
  await q("insert into palavras (conta, termo) values ($1, $2) on conflict do nothing", [eu.id, d.termo]); return {}
})
