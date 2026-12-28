import { usar } from "@/lib/usar"
import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { acaso } from "@/lib/cofre"
import { q } from "@/lib/db"
import { limparHtml } from "@/lib/limpar"
import { guardada } from "@/lib/links"
import { capa, criarModelo, lerModelo, podeCapturar } from "@/lib/modelos"
import { lerPaginaViva } from "@/lib/navegador"
import { travar } from "@/lib/sessao"
import { after } from "next/server"
export const maxDuration = 120
export const POST = rota(z.object({ acao: z.enum(["capturar", "guardar", "nome", "original", "duplicar", "apagar"]), id: z.string().max(40).default(""), url: z.string().max(1500).default(""), nome: z.string().trim().max(120).default(""), ad: z.string().max(40).nullish(), telemovel: z.boolean().default(false), html: z.string().max(4_000_000).default(""), modelado: z.boolean().default(false), fim: z.boolean().default(false) }), async (d, _req, eu) => {
  if (d.acao === "capturar") {
    if (!/^https?:\/\//.test(d.url)) throw new Aviso("A ligação tem de começar por http."); podeCapturar(d.url); await travar(`capturar:${eu.id}`, 30, 60); await usar(eu, "paginas")
    const alvo = await guardada(d.url).then((x) => x.fim).catch(() => d.url); podeCapturar(alvo)
    const { lida, ficheiros } = await lerPaginaViva(alvo, d.telemovel), ad = d.ad && (await q("select 1 from ads where id = $1", [d.ad])).length ? d.ad : null
    return criarModelo(eu.id, lida, { nome: d.nome, ad, ficheiros })
  }
  const m = await lerModelo(d.id, eu.id); if (!m) throw new Aviso("Esta página não existe na sua conta.", 404)
  if (d.acao === "guardar") { if (!d.html) throw new Aviso("Não chegou nada para guardar."); await q("update modelos set html = $3, nome = coalesce(nullif($4, ''), nome), modelado = $5, mudado = now() where id = $1 and conta = $2", [m.id, eu.id, limparHtml(d.html), d.nome, d.modelado]); if (d.fim) after(() => capa(m.id).catch(() => {})); return }
  if (d.acao === "nome") { await q("update modelos set nome = $3 where id = $1 and conta = $2", [m.id, eu.id, d.nome || m.nome]); return }
  if (d.acao === "original") { await q("update modelos set html = inicial, mudado = now() where id = $1 and conta = $2", [m.id, eu.id]); return }
  if (d.acao === "apagar") { await q("delete from modelos where id = $1 and conta = $2", [m.id, eu.id]); return }
  // Uma cópia tem ficheiros seus: apagar o primeiro não estraga o segundo.
  const novo = acaso(9), fs = await q("select id from ficheiros where modelo = $1", [m.id]); let { html, css } = m, at = JSON.stringify(m.atributos), ini = (await q("select inicial from modelos where id = $1", [m.id]))[0].inicial as string
  await q("insert into modelos (id, conta, nome, origem, ad, marca, html, inicial) values ($1,$2,$3,$4,$5,$6,'','')", [novo, eu.id, `${m.nome} (cópia)`.slice(0, 120), m.origem, m.ad, m.marca])
  for (const f of fs) { const k = acaso(12); await q("insert into ficheiros (id, modelo, tipo, original, dados) select $1, $2, tipo, original, dados from ficheiros where id = $3", [k, novo, f.id]); [html, css, at, ini] = [html, css, at, ini].map((x) => x.replaceAll(f.id, k)) }
  await q("update modelos set html = $2, css = $3, atributos = $4, inicial = $5 where id = $1", [novo, html, css, at, ini]); return { id: novo }
}, { max: 4_200_000, pode: "modelar" })
