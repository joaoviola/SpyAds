import "server-only"
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { LOCAL, q } from "./db"
import { Aviso } from "./aviso"

let guardada = ""
/** CHAVE_MESTRA vem do alojamento. No computador cria-se uma sozinha em .dados/chave. */
export function mestra() {
  if (guardada) return guardada
  const k = process.env.CHAVE_MESTRA ?? ""
  if (k.length >= 32) return (guardada = k)
  if (!LOCAL) throw new Aviso("Falta a CHAVE_MESTRA no alojamento, com 32 caracteres ou mais.", 503)
  if (!existsSync(".dados/chave")) { mkdirSync(".dados", { recursive: true }); writeFileSync(".dados/chave", randomBytes(32).toString("hex"), { mode: 0o600 }) }
  return (guardada = readFileSync(".dados/chave", "utf8").trim())
}
/** Uma chave diferente para cada uso, todas tiradas da mestra. */
export const derivar = (uso: string) => createHmac("sha256", mestra()).update(uso).digest()
export const resumo = (s: string) => createHash("sha256").update(s).digest("hex")
export const acaso = (n = 32) => randomBytes(n).toString("base64url")
export const iguais = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest())

export function fechar(texto: string, uso: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", derivar("cofre"), iv); c.setAAD(Buffer.from(uso))
  return Buffer.concat([iv, c.update(texto, "utf8"), c.final(), c.getAuthTag()]).toString("base64")
}
export function abrir(caixa: string, uso: string) {
  const b = Buffer.from(caixa, "base64"), d = createDecipheriv("aes-256-gcm", derivar("cofre"), b.subarray(0, 12)); d.setAAD(Buffer.from(uso)); d.setAuthTag(b.subarray(-16))
  return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8")
}
export async function segredo(nome: string): Promise<string> {
  const r = (await q("select valor from segredos where nome = $1", [nome]))[0]; if (!r) return ""
  try { return abrir(r.valor, nome) } catch { return "" }
}
export const guardarSegredo = (nome: string, valor: string, info: object = {}) => q("insert into segredos (nome, valor, info) values ($1, $2, $3) on conflict (nome) do update set valor = excluded.valor, info = excluded.info, em = now()", [nome, fechar(valor, nome), JSON.stringify(info)])

const derive = (s: string, sal: Buffer) => new Promise<Buffer>((ok, no) => scrypt(s.normalize("NFKC"), sal, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))))
export async function cifrarSenha(s: string) { const sal = randomBytes(16); return `${sal.toString("base64")}.${(await derive(s, sal)).toString("base64")}` }
export async function senhaCerta(s: string, guardado: string) { const [sal, k] = guardado.split(".").map((x) => Buffer.from(x, "base64")); return timingSafeEqual(await derive(s, sal), k) }

// Código de 6 algarismos das aplicações autenticadoras (RFC 6238).
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
export const novoTotp = () => [...randomBytes(32)].map((b) => B32[b & 31]).join("")
export function totp(chave: string, passo = Math.floor(Date.now() / 30000)) {
  let bits = ""; for (const c of chave) bits += B32.indexOf(c).toString(2).padStart(5, "0")
  const k = Buffer.from(bits.match(/.{8}/g)!.map((x) => parseInt(x, 2))), m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(passo))
  const h = createHmac("sha1", k).update(m).digest(), o = h[19] & 15
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0")
}
/** Devolve o passo usado, para que o mesmo código não sirva duas vezes. */
export function totpCerto(chave: string, codigo: string) { const p = Math.floor(Date.now() / 30000); return [p, p - 1, p + 1].find((x) => iguais(totp(chave, x), codigo)) ?? 0 }
