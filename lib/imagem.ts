import "server-only"
import sharp from "sharp"
import { q } from "./db"
import { abrirMedia } from "./media"
import { Aviso } from "./aviso"

/** Impressão digital da imagem (dHash de 64 pontos): igual mesmo com outro tamanho, compressão ou cor. */
export async function impressao(b: Buffer): Promise<string> {
  const p = await sharp(b, { limitInputPixels: 50_000_000 }).rotate().greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer()
  let h = 0n; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h = (h << 1n) | (p[y * 9 + x] > p[y * 9 + x + 1] ? 1n : 0n)
  return BigInt.asIntN(64, h).toString()
}
export async function tratar(b: Buffer) {
  try { return { thumb: await sharp(b, { limitInputPixels: 50_000_000 }).rotate().resize(480, 600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer(), hash: await impressao(b) } } catch { throw new Aviso("Não consegui ler esta imagem. Use JPG, PNG ou WebP.") }
}
/** A forma da peça diz para onde foi pensada: ao alto para Reels e Stories, quase quadrada para o feed. */
export async function forma(b: Buffer): Promise<string> { try { const { width: w = 0, height: h = 0 } = await sharp(b).metadata(), k = w ? h / w : 0; return !k ? "" : k >= 1.6 ? "vertical" : k > 1.08 ? "retrato" : k >= 0.92 ? "quadrado" : "horizontal" } catch { return "" } }
/** Mede as miniaturas que chegaram antes de isto existir. */
export async function medir(max = 200) { for (const a of await q("select id, thumb from ads where thumb is not null and not capa_pagina and tela = '' limit $1", [max])) await q("update ads set tela = $2 where id = $1", [a.id, (await forma(a.thumb)) || "sem"]) }
/** As ligações da Meta e do TikTok expiram: guardamos uma cópia pequena logo que o anúncio chega. */
export async function miniaturas(ids: string[], max = 40) {
  const l = await q("select id, media from ads where id = any($1) and thumb is null and not tentou and jsonb_array_length(media) > 0 limit $2", [ids, max])
  for (let i = 0; i < l.length; i += 6) await Promise.all(l.slice(i, i + 6).map(async (a) => {
    try {
      const m = a.media[0], u = m.tipo === "video" ? m.capa : m.url; if (!u) return
      const r = await abrirMedia(u); const t = await tratar(Buffer.from(await r.arrayBuffer()))
      await q("update ads set thumb = $2, hash = $3::bigint, tentou = true, tela = $4 where id = $1", [a.id, t.thumb, t.hash, await forma(t.thumb)])
    } catch { await q("update ads set tentou = true where id = $1", [a.id]) }
  }))
}
