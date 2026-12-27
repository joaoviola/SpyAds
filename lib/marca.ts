import "server-only"
import { ler } from "./db"
export interface Marca { nome: string; frase: string; cor: string; logo: string }
export const lerMarca = () => ler<Marca>("marca", { nome: "Farejo", frase: "Sinta o que está a vender", cor: "#1d3bd1", logo: "" })
export { sobre } from "./paletas"
