import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
import { documento, lerModelo, porTrocar } from "@/lib/modelos"
import { zip } from "@/lib/zip"
/** O que falta trocar, para o editor mostrar; e o ficheiro final, só com a marca da outra pessoa já fora do texto. */
export const POST = rota(z.object({ id: z.string().max(40) }), async (d, _r, eu) => { const m = await lerModelo(d.id, eu.id); if (!m) throw new Aviso("Esta página não existe na sua conta.", 404); return porTrocar(m) }, { pode: "modelar" })
export const GET = rota(z.object({ id: z.string().max(40), certo: z.string().optional() }), async (d, _r, eu) => {
  const m = await lerModelo(d.id, eu.id); if (!m) throw new Aviso("Esta página não existe na sua conta.", 404); const f = await porTrocar(m)
  if (f.marca) throw new Aviso(`O nome "${m.marca}" ainda aparece ${f.marca} vezes na página. Troque-o pelo seu antes de descarregar.`, 409); if (d.certo !== "1") throw new Aviso("Confirme primeiro que trocou o que era da outra pessoa.", 409)
  let h = documento({ ...m, html: m.html.replace(/ data-fj-[\w-]+="[^"]*"/g, "") }); const ids = [...new Set([...h.matchAll(/\/api\/ficheiro\?id=([\w-]{16})/g)].map((x) => x[1]))], fs = await q("select id, tipo, dados from ficheiros where id = any($1) and modelo = $2", [ids, m.id]), sai: { nome: string; dados: Buffer }[] = []
  for (const [i, x] of fs.entries()) { const n = x.tipo.startsWith("font/") ? `letras/${i + 1}.${x.tipo.slice(5)}` : `imagens/${i + 1}.webp`; h = h.replaceAll(`/api/ficheiro?id=${x.id}`, n); sai.push({ nome: n, dados: Buffer.from(x.dados) }) }
  return new Response(new Uint8Array(zip([{ nome: "index.html", dados: Buffer.from(h) }, ...sai])), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${m.nome.normalize("NFKD").replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-").slice(0, 50) || "pagina"}.zip"`, "Cache-Control": "no-store" } })
}, { pode: "modelar" })
