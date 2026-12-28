import "server-only"
import { lerMarca } from "./marca"
export const marcaNome = async () => (await lerMarca().catch(() => ({ nome: "Farejo" }))).nome
