// Junta a pasta extensao num ZIP para descarregar no site. Corre sozinho antes de cada publicação.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join, relative } from "node:path"
import { crc32, deflateRawSync } from "node:zlib"
// A função que lê as páginas é a mesma no servidor: fica também em lib/captura.ts.
writeFileSync("lib/captura.ts", `// Feito por scripts/extensao.mjs a partir de extensao/captura.js. Não mexer aqui.\nexport const CAPTURA = ${JSON.stringify(readFileSync("extensao/captura.js", "utf8"))}\n`)
// Na Vercel já se sabe a morada do site: a extensão sai ligada a ele, e o dono não escreve nada.
const morada = process.env.MORADA || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : ""); let casa = ""; try { casa = morada ? new URL(morada).origin : "" } catch { console.warn("MORADA inválida") }
const trocado = { "casa.js": `globalThis.FAREJO_CASA = ${JSON.stringify(casa)}\n` }
if (casa) { const m = JSON.parse(readFileSync("extensao/manifest.json", "utf8")); m.host_permissions.push(`${casa}/*`); trocado["manifest.json"] = JSON.stringify(m, null, 2) }
const base = "extensao", ls = []; const anda = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) anda(p); else ls.push(p) } }; anda(base)
// As peças vão também para dentro do site, que faz a extensão na hora com a marca do dono.
writeFileSync("lib/pacote.json", JSON.stringify(Object.fromEntries(ls.map((p) => [relative(base, p).replaceAll("\\", "/"), readFileSync(p).toString("base64")]))))
const partes = [], indice = []; let onde = 0
for (const p of ls) {
  const n = Buffer.from("farejo-extensao/" + relative(base, p).replaceAll("\\", "/")), b = trocado[relative(base, p)] ? Buffer.from(trocado[relative(base, p)]) : readFileSync(p), z = deflateRawSync(b), c = crc32(b), h = Buffer.alloc(30), i = Buffer.alloc(46)
  h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x5c21, 12); h.writeUInt32LE(c, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(b.length, 22); h.writeUInt16LE(n.length, 26)
  i.writeUInt32LE(0x02014b50, 0); i.writeUInt16LE(20, 4); h.copy(i, 6, 4, 30); i.writeUInt32LE(onde, 42); partes.push(h, n, z); indice.push(i, n); onde += 30 + n.length + z.length
}
const t = Buffer.concat(indice), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(ls.length, 8); f.writeUInt16LE(ls.length, 10); f.writeUInt32LE(t.length, 12); f.writeUInt32LE(onde, 16)
writeFileSync("public/farejo-extensao.zip", Buffer.concat([...partes, t, f])); console.log(`Extensão pronta: ${ls.length} ficheiros${casa ? `, ligada a ${casa}` : ""}`)
// As imagens para a loja do Chrome, num só ficheiro para descarregar em Extensão.
import { existsSync } from "node:fs"
if (existsSync("public/loja")) {
  const zs = [], ix = []; let o = 0
  for (const x of readdirSync("public/loja").filter((y) => y.endsWith(".png")).sort()) { const n = Buffer.from(x), b = readFileSync(join("public/loja", x)), c = crc32(b), h = Buffer.alloc(30), i = Buffer.alloc(46); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x5c21, 12); h.writeUInt32LE(c, 14); h.writeUInt32LE(b.length, 18); h.writeUInt32LE(b.length, 22); h.writeUInt16LE(n.length, 26); i.writeUInt32LE(0x02014b50, 0); i.writeUInt16LE(20, 4); h.copy(i, 6, 4, 30); i.writeUInt32LE(o, 42); zs.push(h, n, b); ix.push(i, n); o += 30 + n.length + b.length }
  const t2 = Buffer.concat(ix), f2 = Buffer.alloc(22); f2.writeUInt32LE(0x06054b50, 0); f2.writeUInt16LE(zs.length / 3, 8); f2.writeUInt16LE(zs.length / 3, 10); f2.writeUInt32LE(t2.length, 12); f2.writeUInt32LE(o, 16); writeFileSync("public/loja/imagens.zip", Buffer.concat([...zs, t2, f2]))
}
