import "server-only"
import { Aviso } from "./aviso"
import { q } from "./db"
import { LIMITES, PERMISSOES, pode, type Limite, type Limites, type Permissao } from "./permissoes"
/** Conta antes de fazer, numa só ida à base: dois pedidos ao mesmo tempo não passam o limite. */
export async function usar(c: { id: string; papel: string; limites?: Limites }, l: Limite) {
  const max = c.papel === "dono" ? null : c.limites?.[l] ?? null
  const r = await q("insert into gastos (fonte, conta, n) select $1, $2, 1 where $3::int is null or $3::int > 0 on conflict (dia, fonte, conta) do update set n = gastos.n + 1 where $3::int is null or gastos.n < $3::int returning n", [`uso:${l}`, c.id, max])
  if (!r.length) throw new Aviso(`Chegou ao seu limite de hoje: ${LIMITES[l][0].toLowerCase()} (${max}). Volta a contar amanhã, ou fale com o dono.`, 429)
}
/** Para as rotas que não passam por rota(). */
export function exigir(c: { papel: string; permissoes?: readonly string[] }, p: Permissao) { if (!pode(c, p)) throw new Aviso(`A sua conta não tem esta função: ${PERMISSOES[p][0]}. Fale com o dono.`, 403) }
