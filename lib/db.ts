import "server-only"
import { semChaves } from "./sigilo"
import { NUVEM } from "./casa"
import { SQL, VERSAO } from "./esquema"
type Q = <T = any>(sql: string, p?: unknown[]) => Promise<T[]>
interface Base { q: Q; varios: (sql: string) => Promise<unknown> }
const g = globalThis as unknown as { farejoBase?: Promise<Base> }
/** Sem base de dados configurada, e fora da Vercel, usa uma pasta local (.dados). */
export const LOCAL = !process.env.DATABASE_URL && !process.env.POSTGRES_URL && !NUVEM

async function abrir(): Promise<Base> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
  let b: Base
  if (url) {
    const { Pool } = await import("pg"), pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 })
    pool.on("error", (e) => console.error("base de dados", semChaves(e.message)))
    b = { q: async (s, p) => (await pool.query(s, p as any[])).rows, varios: (s) => pool.query(s) }
  } else {
    if (!LOCAL) throw new Error("Falta a base de dados (DATABASE_URL).")
    const { PGlite } = await import("@electric-sql/pglite"), db = new PGlite("./.dados/base")
    b = { q: async (s, p) => (await db.query(s, p as any[])).rows as any[], varios: (s) => db.exec(s) }
  }
  const v = await b.q("select valor from definicoes where nome = 'esquema'").catch(() => [])
  if (v[0]?.valor !== VERSAO) {
    await b.varios(`begin; select pg_advisory_xact_lock(4207); ${SQL} commit;`)
    await b.q("insert into definicoes values ('esquema', $1) on conflict (nome) do update set valor = excluded.valor", [JSON.stringify(VERSAO)])
  }
  return b
}
const base = () => (g.farejoBase ??= abrir().catch((e) => { g.farejoBase = undefined; throw e }))
/** Duas recolhas a mexer nos mesmos anúncios podem ficar à espera uma da outra: a base corta uma delas e aqui volta-se a pedir. Cada pergunta é uma só operação, por isso repeti-la não duplica nada. */
export const q: Q = async (s, p) => { const b = await base(); for (let n = 0; ; n++) try { return await b.q(s, p) } catch (e) { if (n >= 5 || !["40P01", "40001"].includes((e as { code?: string }).code ?? "")) throw e; await new Promise((r) => setTimeout(r, 40 * 2 ** n * (0.5 + Math.random()))) } }

export async function ler<T>(nome: string, padrao: T): Promise<T> { return ((await q("select valor from definicoes where nome = $1", [nome]))[0]?.valor as T) ?? padrao }
export const gravar = (nome: string, valor: unknown) => q("insert into definicoes values ($1, $2) on conflict (nome) do update set valor = excluded.valor", [nome, JSON.stringify(valor)])
