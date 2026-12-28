import type { Ad } from "./ads"
/** O que se sabe de cada número e de onde vem. Um número que a fonte não dá fica escrito como tal: nunca vira zero, nem se troca por outro parecido. */
export const FONTE = "Dados da fonte", ESTIMATIVA = "Estimativa", FALTA = "Não disponibilizado pela fonte", CALCULADO = "Calculado"
export type Origem = typeof FONTE | typeof ESTIMATIVA | typeof FALTA | typeof CALCULADO
export type IdMetrica = "gostos" | "comentarios" | "partilhas" | "visualizacoes" | "impressoes" | "alcance" | "investimento" | "variacoes"
export interface Metrica { id: IdMetrica; nome: string; v: string | null; curto: string | null; origem: Origem; nota: string }
const curto = (n: number) => (n >= 1e6 ? `${(n / 1e6).toLocaleString("pt-PT", { maximumFractionDigits: 1 })} M` : n >= 1e4 ? `${Math.round(n / 1e3).toLocaleString("pt-PT")} mil` : n.toLocaleString("pt-PT")), todo = (n: number) => n.toLocaleString("pt-PT")
/** "1K-10K" → "1 mil a 10 mil". Um intervalo continua a ser um intervalo. */
export const faixa = (t: string) => t.trim().replace(/([\d.,]+)\s*K/gi, "$1 mil").replace(/([\d.,]+)\s*M\b/gi, "$1 M").replace(/\s*[-–]\s*/, " a ").slice(0, 40)
export function metricas(a: Pick<Ad, "rede" | "origem" | "alcance" | "versoes" | "detalhes" | "nota">): Metrica[] {
  const d = a.detalhes ?? {}, M = (id: IdMetrica, nome: string, n: number | string | null | undefined, origem: Origem, nota: string): Metrica => (n == null || n === "" ? { id, nome, v: null, curto: null, origem: FALTA, nota: "" } : { id, nome, v: typeof n === "number" ? todo(n) : n, curto: typeof n === "number" ? curto(n) : n, origem, nota })
  // Em anúncios da Meta, "gostos" são os da página, não os do anúncio: não se mostram aqui.
  const centro = a.nota > 0, nivel = /high/i.test(d.orcamento ?? "") ? "Alto" : /medium/i.test(d.orcamento ?? "") ? "Médio" : /low/i.test(d.orcamento ?? "") ? "Baixo" : ""
  return [
    M("gostos", "Gostos", centro ? d.gostos : null, FONTE, "TikTok Creative Center"),
    M("comentarios", "Comentários", centro ? d.comentarios : null, FONTE, "TikTok Creative Center"),
    M("partilhas", "Partilhas", centro ? d.partilhas : null, FONTE, "TikTok Creative Center"),
    M("visualizacoes", "Visualizações", null, FONTE, ""),
    M("impressoes", "Impressões", d.impressoes, ESTIMATIVA, "Intervalo publicado pela Meta"),
    d.alcanceFaixa ? M("alcance", "Pessoas alcançadas", faixa(d.alcanceFaixa), ESTIMATIVA, "Intervalo do TikTok, só na Europa") : a.rede === "tiktok" ? M("alcance", "Pessoas alcançadas", a.alcance ? `${curto(a.alcance)} ou mais` : null, ESTIMATIVA, "Número arredondado pelo TikTok, só na Europa") : M("alcance", "Pessoas alcançadas", a.alcance, FONTE, "Só Europa e Reino Unido"),
    d.gasto ? M("investimento", "Investimento", d.gasto, ESTIMATIVA, "Intervalo publicado pela Meta") : M("investimento", "Investimento", nivel, ESTIMATIVA, "Nível indicado pelo TikTok, sem valor em dinheiro"),
    // A API oficial da Meta e o TikTok não dizem quantas versões há: a fonte mundial e a extensão dizem.
    M("variacoes", "Variações", a.rede === "meta" && a.origem !== "oficial" ? a.versoes : a.versoes > 1 ? a.versoes : null, FONTE, "Versões do mesmo criativo"),
  ]
}
/** Uma leitura prudente: tempo e distribuição são factos, lucro não se vê de fora. */
export function leitura(a: Pick<Ad, "dias" | "ativo" | "paises" | "plataformas" | "pontos" | "inicio">) {
  if (!a.inicio) return "A fonte não diz desde quando este anúncio corre, por isso não lhe dou uma classificação. Os dados disponíveis não permitem confirmar a rentabilidade."
  const larga = a.plataformas.length > 1 || a.paises.length > 1, l = a.pontos >= 5 ? "longevidade elevada" : a.pontos >= 3 ? "longevidade média" : "pouco tempo de observação"
  return `Este anúncio apresenta ${l}${a.pontos >= 3 ? (larga ? " e distribuição consistente" : " e distribuição concentrada num só lugar") : ""}${a.ativo ? "" : ", e já não está no ar"}. Os dados disponíveis não permitem confirmar a rentabilidade.`
}
