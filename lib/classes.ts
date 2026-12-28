/** As seis classificações, só pelo tempo no ar. Versões, alcance e gostos são sinais à parte: não sobem nem descem a classe. Tempo no ar não é lucro. */
export const CLASSES = [
  { id: "teste", nome: "Em teste", min: 0, max: 14, dias: "1 a 14 dias" },
  { id: "observacao", nome: "Em observação", min: 15, max: 29, dias: "15 a 29 dias" },
  { id: "promissor", nome: "Promissor", min: 30, max: 44, dias: "30 a 44 dias" },
  { id: "validado", nome: "Validado", min: 45, max: 89, dias: "45 a 89 dias" },
  { id: "vencedor", nome: "Vencedor", min: 90, max: 179, dias: "90 a 179 dias" },
  { id: "altamente", nome: "Altamente vencedor", min: 180, max: Infinity, dias: "180 dias ou mais" },
] as const
export type Classe = (typeof CLASSES)[number]["id"]
/** 1 a 6. Zero quando a fonte não diz desde quando corre: não se adivinha. */
export const classeDe = (dias: number | null | undefined) => (dias == null ? 0 : CLASSES.findIndex((c) => dias <= c.max) + 1)
export const nivel = (n: number) => CLASSES[n - 1] ?? { id: "sem", nome: "Duração desconhecida", min: 0, max: 0, dias: "A fonte não diz desde quando corre" }
