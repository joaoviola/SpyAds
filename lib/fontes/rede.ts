import { AsyncLocalStorage } from "node:async_hooks"
/** O que se passou numa recolha, anotado por baixo de todos os pedidos que ela faz. */
export interface Medida { http: number | null; pedidas: number; recebidas: number; tentativas: number; erros: string[] }
export const novaMedida = (): Medida => ({ http: null, pedidas: 0, recebidas: 0, tentativas: 0, erros: [] })
export const medida = new AsyncLocalStorage<Medida>()
const PASSAGEIRO = new Set([408, 425, 429, 500, 502, 503, 504, 520, 522, 524])
/** Quanto a fonte pede para esperar, em milissegundos. Aceita segundos ou uma data. */
export function esperaPedida(h: string | null, agora = Date.now()) { if (!h) return null; const s = Number(h); if (Number.isFinite(s)) return Math.max(0, s * 1000); const d = Date.parse(h); return Number.isNaN(d) ? null : Math.max(0, d - agora) }
/** Espera a dobrar, com um pouco de acaso para os pedidos não voltarem todos ao mesmo tempo. */
export const recuo = (n: number, base = 400, max = 8000, acaso = Math.random()) => Math.min(max, base * 2 ** n) * (0.5 + acaso / 2)
/** Uma fonte que falha muitas vezes seguidas descansa um minuto. As outras não dão por isso. */
export class Disjuntor {
  falhas = 0; ate = 0
  constructor(public max = 6, public pausa = 60_000) {}
  aberto(agora = Date.now()) { return this.ate > agora }
  bem() { this.falhas = 0; this.ate = 0 }
  mal(espera = 0, agora = Date.now()) { this.falhas++; if (espera || this.falhas >= this.max) { this.ate = agora + Math.min(10 * 60_000, Math.max(espera, this.pausa)); this.falhas = 0 } }
}
const disjuntores = new Map<string, Disjuntor>(), de = (f: string) => disjuntores.get(f) ?? disjuntores.set(f, new Disjuntor()).get(f)!
export interface Opcoes { tentativas?: number; tempo?: number; prazo?: number; base?: number; dorme?: (ms: number) => Promise<unknown>; fetch?: typeof fetch; disjuntor?: Disjuntor }
/** Um fetch que insiste quando vale a pena: rede em baixo, resposta lenta, 429 e 5xx. Um 4xx é uma resposta, não se repete. Só serve para ler. */
export function insistir(fonte: string, o: Opcoes = {}): typeof fetch {
  const { tentativas = 3, tempo = 16_000, prazo = 30_000, base = 400, dorme = (ms) => new Promise((r) => setTimeout(r, ms)) } = o, d = o.disjuntor ?? de(fonte)
  return async (u, i) => {
    const m = medida.getStore(), fim = Date.now() + prazo; if (m) m.pedidas++
    if (d.aberto()) { m?.erros.push(`${fonte} em pausa por falhas seguidas`); throw new Error("em pausa") }
    for (let n = 0; ; n++) {
      if (m && n) m.tentativas++
      const { signal: _s, ...resto } = i ?? {}; void _s
      let r: Response | null = null, porque = ""
      try { r = await (o.fetch ?? globalThis.fetch)(u, { ...resto, signal: AbortSignal.timeout(Math.max(1000, Math.min(tempo, fim - Date.now()))) }) } catch (e) { porque = (e as Error).name === "TimeoutError" ? "sem resposta a tempo" : "ligação falhou" }
      if (m && r) m.http = r.status
      if (r && !PASSAGEIRO.has(r.status)) { d.bem(); if (m && r.ok) m.recebidas++; return r }
      const pede = esperaPedida(r?.headers.get("retry-after") ?? null), espera = pede ?? recuo(n, base); m?.erros.push(`${fonte}: ${r ? `HTTP ${r.status}` : porque}`)
      if (n + 1 >= tentativas || Date.now() + espera > fim) { d.mal(r?.status === 429 ? pede ?? 1 : 0); if (r) return r; throw new Error(porque) }
      void r?.body?.cancel().catch(() => {}); await dorme(espera)
    }
  }
}
