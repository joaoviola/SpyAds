import "server-only"
import { Aviso } from "./aviso"
import { mediaBoa } from "./media-boa"
export { mediaBoa }
export async function abrirMedia(u: string, range?: string | null) {
  if (!mediaBoa(u)) throw new Aviso("Este ficheiro não está numa morada conhecida da Meta ou do TikTok.")
  const r = await fetch(u, { redirect: "error", headers: range && /^bytes=\d*-\d*$/.test(range) ? { Range: range } : {}, signal: AbortSignal.timeout(20_000), cache: "no-store" }).catch(() => null)
  if (!r || !r.ok || !r.body) throw new Aviso("A ligação deste ficheiro expirou. Abra o anúncio na biblioteca oficial, com a extensão ligada, para o apanhar de novo.", 410)
  if (!/^(image\/(jpeg|png|webp|gif|avif)|video\/)/.test(r.headers.get("content-type") ?? "")) throw new Aviso("O ficheiro não é uma imagem nem um vídeo.", 415)
  return r
}
