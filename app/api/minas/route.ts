import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { PLATAFORMAS } from "@/lib/classificar"
import { acaso } from "@/lib/cofre"
import { q } from "@/lib/db"
import { ofertas, volta, type Mina } from "@/lib/minas"
import { palavrasDe } from "@/lib/nichos"
import { PAISES } from "@/lib/regioes"
import { travar } from "@/lib/sessao"
import { usar } from "@/lib/usar"
export const maxDuration = 90
/** O minerador: cada mina é de uma só conta. Procura uma palavra de cada vez e segue os funis do que encontra. */
export const POST = rota(z.object({ acao: z.enum(["criar", "minerar", "parar", "ligar", "apagar"]), id: z.string().max(40).default(""), nicho: z.string().max(30).default(""), palavras: z.string().max(400).default(""), rede: z.enum(["", "facebook", "instagram", "tiktok"]).default(""), pais: z.string().regex(/^([A-Z]{2})?$/).default(""), plataforma: z.string().max(40).default(""), dias: z.coerce.number().int().min(0).max(365).default(0), tela: z.enum(["", "vertical", "feed", "horizontal"]).default("") }), async (d, _r, eu) => {
  if (d.acao === "criar") {
    if (d.pais && !Object.hasOwn(PAISES, d.pais)) throw new Aviso("Esse país não existe na lista."); if (d.plataforma && !PLATAFORMAS.some((x) => x.id === d.plataforma)) throw new Aviso("Essa plataforma não existe na lista.")
    const suas = d.palavras.split(/[,\n;]+/).map((x) => x.trim().slice(0, 50)).filter((x) => x.length > 1), l = [...new Set([...suas, ...palavrasDe(d.nicho, d.pais)])].slice(0, 12); if (!l.length) throw new Aviso("Escolha um nicho ou escreva pelo menos uma palavra.")
    if ((await q("select count(*)::int as n from minas where conta = $1", [eu.id]))[0].n >= 20) throw new Aviso("Já tem 20 minas. Apague uma primeiro.")
    const { NICHOS } = await import("@/lib/nichos"), nome = suas.length ? suas.slice(0, 3).join(", ") : NICHOS.find((x) => x.id === d.nicho)!.nome, id = acaso(9)
    await q("insert into minas (id, conta, nome, palavras, rede, pais, plataforma, min_dias, tela) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)", [id, eu.id, nome.slice(0, 80), l, d.rede, d.pais, d.plataforma, d.dias, d.tela]); return { id }
  }
  const m = (await q("select * from minas where id = $1 and conta = $2", [d.id, eu.id]))[0] as Mina | undefined; if (!m) throw new Aviso("Essa mina não existe.", 404)
  if (d.acao === "apagar") { await q("delete from minas where id = $1", [m.id]); return }
  if (d.acao !== "minerar") { await q("update minas set ativa = $2 where id = $1", [m.id, d.acao === "ligar"]); return }
  await travar(`mina:${eu.id}`, 60, 60); await usar(eu, "pesquisas"); const r = await volta(m, true); return { ...r, ofertas: (await ofertas(m, eu.id)).l.length }
}, { pode: "pesquisar" })
