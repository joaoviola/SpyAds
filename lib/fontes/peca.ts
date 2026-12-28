import "server-only"
import { contarVariacoes, type Media } from "../ads"
import { dominioDe, ligacao } from "../classificar"
import { segredo } from "../cofre"
import { q } from "../db"
import { miniaturas } from "../imagem"
import { mediaBoa } from "../media-boa"
import { chaveOferta, eAfiliado } from "../oferta"
import { lerMeta } from "./mundial"
import { insistir } from "./rede"
const ir = insistir("meta-peca", { tentativas: 2, tempo: 12_000, prazo: 16_000 })
/** Tira da página o objeto que descreve o anúncio, contando as chavetas. */
export function lerPeca(h: string): any | null {
  for (let i = h.indexOf('"snapshot":{'); i >= 0; i = h.indexOf('"snapshot":{', i + 12)) {
    const c = i + 11; let n = 0, dentro = false; for (let j = c; j < Math.min(h.length, c + 400_000); j++) { const x = h[j]; if (dentro) { if (x === "\\") j++; else if (x === '"') dentro = false; continue } if (x === '"') dentro = true; else if (x === "{") n++; else if (x === "}" && !--n) { try { return JSON.parse(h.slice(c, j + 1)) } catch { break } } }
  }
  return null
}
/** A imagem ou o vídeo de um anúncio da Meta. A API não os manda na lista: dá um endereço para ver cada anúncio, que se abre com o acesso do dono. O acesso nunca fica guardado nem aparece em erros. Se a Meta não mostrar, não se insiste. */
export async function pecas(ids: string[] | null, max = 8, tempo = 25_000, forca = false): Promise<{ feitas: number; falhas: number; porque?: string }> {
  const l = (await q("select id from ads where rede = 'meta' and origem = 'oficial' and ($3 or (jsonb_array_length(media) = 0 and (peca_em is null or peca_em < now() - interval '3 days'))) and ($1::text[] is null or id = any($1)) order by ativo desc, criado desc limit $2", [ids, max, forca])).map((x) => x.id as string), t = l.length ? await segredo("meta") : null; if (!t) return { feitas: 0, falhas: 0 }
  const n = (await q("insert into tentativas values ('pecas-meta', $1, now() + interval '1 day') on conflict (chave) do update set n = case when tentativas.ate < now() then excluded.n else tentativas.n + excluded.n end, ate = case when tentativas.ate < now() then excluded.ate else tentativas.ate end returning n", [l.length]))[0].n; if (n > 3000) return { feitas: 0, falhas: 0 }
  const fim = Date.now() + tempo, boas: string[] = []; let falhas = 0, porque = ""
  const um = async () => { for (let id = l.shift(); id && Date.now() < fim && falhas < 4; id = l.shift()) {
    const r = await ir(`https://www.facebook.com/ads/archive/render_ad/?${new URLSearchParams({ id: id.slice(5), access_token: t })}`, { headers: { Accept: "text/html" }, cache: "no-store" }).catch(() => null), h = r?.ok ? (await r.text()).slice(0, 3_000_000) : "", s = lerPeca(h)
    if (!s) { falhas++; porque = [`HTTP ${r?.status ?? 0}, ${h.length}`, `snap ${(h.match(/snapshot/g) ?? []).length}`, ...[...h.matchAll(/(?:scontent|video|external)[\w.-]*\.fbcdn\.net|<video|<img|image_url|video_hd|ad_archive|adArchive/g)].slice(0, 60).filter((_, i) => i % 6 === 0).map((m) => h.slice(Math.max(0, m.index! - 70), m.index! + 40).replace(/\s+/g, " "))].join(" ¦ ").split(t).join("…").slice(0, 1500); console.warn("peça da Meta", r?.status ?? 0, h.length); await q("update ads set peca_em = now() where id = $1", [id]); continue }
    const a = lerMeta({ ad_archive_id: id.slice(5), snapshot: s, is_active: true }, 0, ""), m = (a.media ?? []).filter((x: Media) => mediaBoa(x.url)).slice(0, 12), u = ligacao(a.link)
    await q("update ads set peca_em = now(), media = case when jsonb_array_length($2::jsonb) > 0 then $2::jsonb else media end, formato = coalesce(nullif($3, ''), formato), link = coalesce(nullif($4, ''), link), dominio = coalesce(nullif($5, ''), dominio), oferta = coalesce(nullif($6, ''), oferta), afiliado = afiliado or $7, cta = coalesce(nullif($8, ''), cta), tentou = false, mapeado = case when $4 <> '' and link = '' then null else mapeado end where id = $1", [id, JSON.stringify(m), a.formato ?? "", u, u ? dominioDe(u) : "", u ? chaveOferta(u) : "", u ? eAfiliado(u) : false, String(a.cta ?? "").slice(0, 60)]); boas.push(id)
  } }
  await Promise.all([um(), um(), um()]); if (boas.length) { await miniaturas(boas, boas.length); await contarVariacoes(boas) } return { feitas: boas.length, falhas, porque }
}
