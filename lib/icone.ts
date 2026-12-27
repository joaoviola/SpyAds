import "server-only"
import sharp from "sharp"
import type { Marca } from "./marca"
import { sobre } from "./paletas"
/** O logótipo de origem: uma lupa com fogo dentro. */
export const lupa = (cor: string, t: number, k = 1) => { const n = 64 * k, x = (t - n) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}"><g transform="translate(${x} ${x}) scale(${k})" fill="${cor}"><circle cx="27" cy="27" r="20" fill="none" stroke="${cor}" stroke-width="6"/><path d="m42 42 15 15" fill="none" stroke="${cor}" stroke-width="8" stroke-linecap="round"/><path d="M28 14c1 5 8 8 8 15a9 9 0 0 1-18 0c0-4 2-6 4-8 0 2 1 3 2 4 2-3 1-7 4-11Z"/></g></svg>` }
/** Todos os ícones saem do mesmo logótipo: separador do navegador, telemóvel, extensão e loja. */
export async function icone(m: Pick<Marca, "cor" | "logo">, t: number, tipo: "app" | "cheio" | "loja" = "app"): Promise<Buffer> {
  // "cheio" enche o quadrado, porque o Android recorta-o; "loja" deixa a margem transparente que a loja do Chrome pede.
  const lado = tipo === "loja" ? Math.round(t * 0.75) : t, raio = tipo === "cheio" ? 0 : Math.round(lado * 0.22), dentro = Math.round(lado * (tipo === "cheio" ? 0.52 : 0.64)), x = Math.round((t - lado) / 2)
  const base = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}"><rect x="${x}" y="${x}" width="${lado}" height="${lado}" rx="${raio}" fill="${m.cor}"/></svg>`)
  const peca = m.logo ? await sharp(Buffer.from(m.logo.split(",")[1], "base64")).resize(dentro, dentro, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer() : await sharp(Buffer.from(lupa(sobre(m.cor), dentro, dentro / 64))).png().toBuffer()
  return sharp(base).composite([{ input: peca, gravity: "centre" }]).png().toBuffer()
}
