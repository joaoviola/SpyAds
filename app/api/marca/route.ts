import { z } from "zod"
import sharp from "sharp"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { gravar } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
export const POST = rota(z.object({ nome: z.string().trim().min(2, "O nome é curto demais.").max(24).optional(), frase: z.string().trim().max(80).optional(), cor: z.string().regex(/^#[0-9a-f]{6}$/i, "Cor inválida.").optional(), logo: z.string().max(2_000_000).nullish() }), async (d) => {
  const m0 = await lerMarca(); let logo = m0.logo
  if (d.logo === "") logo = ""
  else if (d.logo) { const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(d.logo); if (!m) throw new Aviso("O logótipo tem de ser PNG, JPG ou WebP."); try { logo = `data:image/webp;base64,${(await sharp(Buffer.from(m[2], "base64")).resize(512, 512, { fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toBuffer()).toString("base64")}` } catch { throw new Aviso("Não consegui ler o logótipo.") } }
  await gravar("marca", { nome: d.nome ?? m0.nome, frase: d.frase ?? m0.frase, cor: (d.cor ?? m0.cor).toLowerCase(), logo })
}, { max: 2_100_000, dono: true })
