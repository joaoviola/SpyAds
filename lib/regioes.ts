export const PAISES: Record<string, string> = { AO: "Angola", BR: "Brasil", MZ: "Moçambique", PT: "Portugal", CV: "Cabo Verde", GW: "Guiné-Bissau", ST: "São Tomé e Príncipe", TL: "Timor-Leste", US: "Estados Unidos", CA: "Canadá", MX: "México", AR: "Argentina", CL: "Chile", CO: "Colômbia", PE: "Peru", UY: "Uruguai", PY: "Paraguai", BO: "Bolívia", EC: "Equador", VE: "Venezuela", CR: "Costa Rica", PA: "Panamá", DO: "República Dominicana", GT: "Guatemala", ES: "Espanha", FR: "França", IT: "Itália", DE: "Alemanha", GB: "Reino Unido", IE: "Irlanda", NL: "Países Baixos", BE: "Bélgica", CH: "Suíça", AT: "Áustria", PL: "Polónia", SE: "Suécia", DK: "Dinamarca", RO: "Roménia", GR: "Grécia", ZA: "África do Sul", NA: "Namíbia", CD: "R. D. Congo", CG: "Congo", ZM: "Zâmbia", NG: "Nigéria", GH: "Gana", KE: "Quénia", SN: "Senegal", CI: "Costa do Marfim", CM: "Camarões", MA: "Marrocos", DZ: "Argélia", EG: "Egito", AE: "Emirados Árabes", SA: "Arábia Saudita", TR: "Turquia", IL: "Israel", IN: "Índia", ID: "Indonésia", PH: "Filipinas", MY: "Malásia", TH: "Tailândia", VN: "Vietname", JP: "Japão", KR: "Coreia do Sul", AU: "Austrália", NZ: "Nova Zelândia" }
export const PADRAO = ["AO", "BR", "MZ", "PT"]
/** Os primeiros quatro países de cada região são os que uma pesquisa ao vivo consulta. */
export const REGIOES: { id: string; nome: string; paises: string[] }[] = [
  { id: "locais", nome: "Ofertas locais", paises: PADRAO },
  { id: "internacional", nome: "Internacionais", paises: ["US", "GB", "ES", "CA", "AU", "FR", "DE", "IT", "MX", "AE", "ZA", "NL", "IN"] },
  { id: "lusofono", nome: "Língua portuguesa", paises: ["AO", "BR", "PT", "MZ", "CV", "GW", "ST", "TL"] },
  { id: "norte", nome: "América do Norte", paises: ["US", "CA", "MX"] },
  { id: "sul", nome: "América do Sul", paises: ["BR", "AR", "CO", "CL", "PE", "UY", "PY", "BO", "EC", "VE"] },
  { id: "latam", nome: "LATAM", paises: ["MX", "CO", "BR", "AR", "CL", "PE", "UY", "PY", "BO", "EC", "VE", "CR", "PA", "DO", "GT"] },
  { id: "europa", nome: "Europa", paises: ["PT", "ES", "FR", "GB", "DE", "IT", "IE", "NL", "BE", "CH", "AT", "PL", "SE", "DK", "RO", "GR"] },
  { id: "africa", nome: "África", paises: ["ZA", "NG", "AO", "MZ", "NA", "CD", "CG", "ZM", "GH", "KE", "SN", "CI", "CM", "MA", "DZ", "EG", "CV", "GW", "ST"] },
  { id: "medio-oriente", nome: "Médio Oriente", paises: ["AE", "SA", "TR", "IL", "EG"] },
  { id: "asia", nome: "Ásia e Pacífico", paises: ["IN", "ID", "PH", "MY", "TH", "VN", "JP", "KR", "AU", "NZ"] },
  { id: "todas", nome: "Todo o mundo", paises: [] },
]
/** Onde a Meta devolve anúncios comerciais pela porta oficial, e onde o TikTok publica a biblioteca. */
export const UE = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB"]
export const TIKTOK = [...UE, "CH", "NO", "IS", "LI", "TR"]
/** Porta oficial. A lista publicada pelo TikTok inclui o Brasil, mas a API recusa-o ("BR is not supported", 27/12/2026). */
export const TIKTOK_OFICIAL = [...UE, "CH", "NO", "IS", "LI"]
/** Países em que o TikTok Creative Center mostra os anúncios com melhor desempenho. */
export const CENTRO = ["AR", "AU", "BR", "CA", "CO", "FR", "DE", "ID", "IT", "JP", "MY", "MX", "NL", "PK", "PH", "RO", "SA", "SG", "ZA", "KR", "ES", "SE", "TH", "TR", "AE", "GB", "US", "VN"]
export const centroDe = (pais: string) => `https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en?period=30&region=${pais}`
export const nomePais = (c: string) => { if (PAISES[c]) return PAISES[c]; try { return new Intl.DisplayNames(["pt-PT"], { type: "region" }).of(c) ?? c } catch { return c } }
export function paisesDe(regiao: string, pais: string, locais: string[] = PADRAO) { if (pais) return [pais]; if (regiao === "locais") return locais; return REGIOES.find((r) => r.id === regiao)?.paises ?? [] }
