import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { acaso, resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
import { LIMITES, TODAS, type Limite, type Permissao } from "@/lib/permissoes"
import { travar } from "@/lib/sessao"
async function convite(id: string) { const t = acaso(24); await q("delete from convites where conta = $1", [id]); await q("insert into convites values ($1, $2, now() + interval '3 days')", [resumo(t), id]); return { caminho: `/convite/${t}` } }
/** Fecha tudo no mesmo instante: site, extensão e convites por usar. */
const fechar = async (id: string) => { for (const t of ["sessoes", "aparelhos", "convites", "pedidos"]) await q(`delete from ${t} where conta = $1`, [id]) }
const lim = z.coerce.number().int().min(0).max(100_000), forma = z.object({
  acao: z.enum(["criar", "editar", "convite", "suspender", "ativar", "sair", "eliminar", "recuperar", "apagar"]), id: z.string().max(40).default(""), nome: z.string().trim().max(60).default(""), email: z.string().trim().toLowerCase().max(200).default(""),
  permissoes: z.array(z.enum(TODAS as [Permissao, ...Permissao[]])).max(TODAS.length).default([]), limites: z.partialRecord(z.enum(Object.keys(LIMITES) as [Limite, ...Limite[]]), z.union([z.literal(""), lim])).default({} as any),
})
/** Não há registo aberto: só o dono abre contas. Nada aqui mexe na conta do dono, nem mostra ou recebe palavras-passe. */
export const POST = rota(forma, async (d, _r, eu) => {
  await travar(`contas:${eu.id}`, 120, 60)
  const escreve = (conta: string, acao: string, detalhe = "") => q("insert into atividade (autor, conta, acao, detalhe) values ($1, $2, $3, $4)", [eu.nome, conta, acao, detalhe.slice(0, 300)])
  const dados = () => { if (d.nome.length < 2 || !z.string().email().safeParse(d.email).success) throw new Aviso("Escreva o nome e um e-mail válido."); return [d.nome, d.email, [...new Set(d.permissoes)], JSON.stringify(Object.fromEntries(Object.entries(d.limites).filter((x) => x[1] !== "" && x[1] != null)))] }
  const repetido = async (id = "") => { const x = (await q("select eliminada from contas where email = $1 and id <> $2", [d.email, id]))[0]; if (x) throw new Aviso(x.eliminada ? "Esse e-mail é de uma conta eliminada. Recupere-a, em baixo, em vez de abrir outra." : "Já existe uma conta com esse e-mail.", 409) }
  if (d.acao === "criar") {
    const v = dados(); await repetido(); const id = acaso(9), r = await q("insert into contas (id, nome, email, permissoes, limites) values ($1, $2, $3, $4, $5) on conflict do nothing returning id", [id, ...v]); if (!r.length) throw new Aviso("Já existe uma conta com esse e-mail.", 409)
    await escreve(`${d.nome} (${d.email})`, "Abriu a conta"); return convite(id)
  }
  const c = (await q("select id, nome, email, permissoes, limites, ativa, eliminada from contas where id = $1 and papel = 'membro'", [d.id]))[0]; if (!c) throw new Aviso("Essa conta não existe.", 404); const dela = `${c.nome} (${c.email})`
  if (c.eliminada && !["recuperar", "apagar"].includes(d.acao)) throw new Aviso("Esta conta está eliminada. Recupere-a primeiro.", 409)
  if (d.acao === "editar") {
    const v = dados(); await repetido(c.id); await q("update contas set nome = $2, email = $3, permissoes = $4, limites = $5 where id = $1", [c.id, ...v])
    // Quem perde a extensão fica sem ela logo. Quem muda de e-mail entra outra vez.
    if (!d.permissoes.includes("extensao")) await q("delete from aparelhos where conta = $1", [c.id]); if (c.email !== d.email) await q("delete from sessoes where conta = $1", [c.id])
    await escreve(dela, "Mudou a conta", [c.nome !== d.nome ? `nome: ${d.nome}` : "", c.email !== d.email ? `e-mail: ${d.email}` : "", `funções: ${d.permissoes.join(", ") || "nenhuma"}`].filter(Boolean).join("; ")); return { mensagem: "Guardado." }
  }
  if (d.acao === "convite") { if (!c.ativa) throw new Aviso("Esta conta está suspensa. Volte a abri-la primeiro.", 409); await escreve(dela, "Criou uma ligação de palavra-passe"); return convite(c.id) }
  if (d.acao === "sair") { await q("delete from sessoes where conta = $1", [c.id]); await q("delete from aparelhos where conta = $1", [c.id]); await escreve(dela, "Terminou todas as sessões"); return { mensagem: "Saiu de todos os aparelhos." } }
  if (d.acao === "suspender") { await q("update contas set ativa = false where id = $1", [c.id]); await fechar(c.id); await escreve(dela, "Suspendeu a conta"); return }
  if (d.acao === "ativar") { await q("update contas set ativa = true where id = $1", [c.id]); await escreve(dela, "Voltou a abrir a conta"); return }
  if (d.acao === "eliminar") { await q("update contas set eliminada = now(), ativa = false where id = $1", [c.id]); await fechar(c.id); await escreve(dela, "Eliminou a conta", "Recuperável durante 30 dias"); return }
  if (d.acao === "recuperar") { if (!c.eliminada) throw new Aviso("Esta conta não está eliminada.", 409); await q("update contas set eliminada = null, ativa = true where id = $1", [c.id]); await escreve(dela, "Recuperou a conta"); return }
  // Apagar de vez só depois de eliminar: são precisos dois passos para perder o trabalho de alguém.
  if (!c.eliminada) throw new Aviso("Elimine a conta primeiro.", 409)
  await q("delete from contas where id = $1", [c.id]); await escreve(dela, "Apagou a conta de vez")
}, { dono: true })
