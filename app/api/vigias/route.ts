import { after } from "next/server"
import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { acaso } from "@/lib/cofre"
import { dominioDe } from "@/lib/classificar"
import { q } from "@/lib/db"
import { perfilDe } from "@/lib/oferta"
import { acharPaginas } from "@/lib/pagina-fb"
import { avisarVigias } from "@/lib/avisos"
import { verVigias } from "@/lib/agenda"
import { miniaturas } from "@/lib/imagem"
export const maxDuration = 60
export const POST = rota(z.object({ acao: z.enum(["criar", "apagar", "lidas", "ver"]), id: z.string().max(40).default(""), tipo: z.enum(["anunciante", "termo", "dominio"]).default("termo"), rede: z.enum(["meta", "tiktok"]).default("meta"), valor: z.string().trim().max(300).default(""), nome: z.string().trim().max(120).default(""), pais: z.string().regex(/^(ALL|[A-Z]{2})$/).default("ALL") }), async (d, _req, eu) => {
  if (d.acao === "apagar") await q("delete from vigias where id = $1 and conta = $2", [d.id, eu.id])
  else if (d.acao === "lidas") await q("update novidades set lida = true where vigia = $1 and vigia in (select id from vigias where conta = $2)", [d.id, eu.id])
  else if (d.acao === "ver") { const r = await verVigias(10, eu.id); after(async () => { await avisarVigias(eu.id).catch(() => 0); await miniaturas(r.ids) }); return { vistas: r.vistas, novos: r.novos } }
  else {
    let v = d.tipo === "dominio" ? dominioDe(d.valor) : d.valor; if (!v) throw new Aviso("Escreva o que quer vigiar.")
    if (d.tipo === "anunciante" && d.rede === "meta" && !/^\d+$/.test(v)) {
      const r = await acharPaginas(perfilDe(v) || v); if (!r.certo) throw new Aviso(r.paginas.length ? `Encontrei ${r.paginas.length} páginas parecidas. Pesquise a página lá em cima, abra a certa e carregue em Avisar quando lançar.` : "Ainda não encontrei anúncios dessa página. Confirme a ligação.")
      v = r.certo; d.nome ||= r.paginas.find((x) => x.id === v)?.nome ?? ""
    }
    if ((await q("select count(*)::int as n from vigias where conta = $1", [eu.id]))[0].n >= 100) throw new Aviso("Já tem 100 vigias. Apague uma primeiro.")
    if ((await q("select 1 from vigias where tipo = $1 and rede = $2 and valor = $3 and pais = $4 and conta = $5", [d.tipo, d.rede, v, d.pais, eu.id])).length) throw new Aviso("Já está a vigiar isto.")
    const id = acaso(9); await q("insert into vigias (id, tipo, rede, valor, nome, pais, conta) values ($1,$2,$3,$4,$5,$6,$7)", [id, d.tipo, d.rede, v, d.nome || v, d.pais, eu.id]); return { id }
  }
}, { pode: "alertas" })
