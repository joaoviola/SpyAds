import "server-only"
import type { Limites } from "./permissoes"
import { AsyncLocalStorage } from "node:async_hooks"
/** A conta por quem se está a trabalhar, para os gastos ficarem em nome de quem os fez. Vazio: a ronda diária. */
export const quem = new AsyncLocalStorage<{ id: string; papel: string; limites?: Limites }>()
