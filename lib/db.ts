import "server-only"
import { NUVEM } from "./casa"
import { SQL, VERSAO } from "./esquema"
export type Q = <T = any>(sql: string, p?: unknown[]) => Promise<T[]>
interface Base { q: Q; varios: (sql: string) => Promise<unknown> }
const g = globalThis as unknown as { farejoBase?: Promise<Base> }
/** Sem base de dados configurada, e fora da Vercel, usa uma pasta local (.dados). */
export const LOCAL = !process.env.DATABASE_URL && !process.env.POSTGRES_URL && !NUVEM

async function abrir(): Promise<Base> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
  let b: Base
  if (url) {
    const { Pool } = await import("pg"), pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 })
    pool.on("error", (e) => console.error("base de dados", e.message))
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
export const q: Q = async (s, p) => (await base()).q(s, p)

export async function ler<T>(nome: string, padrao: T): Promise<T> { return ((await q("select valor from definicoes where nome = $1", [nome]))[0]?.valor as T) ?? padrao }
export const gravar = (nome: string, valor: unknown) => q("insert into definicoes values ($1, $2) on conflict (nome) do update set valor = excluded.valor", [nome, JSON.stringify(valor)])
