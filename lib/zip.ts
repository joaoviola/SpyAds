import { crc32, deflateRawSync } from "node:zlib"
/** Um ZIP simples, feito na hora. */
export function zip(l: { nome: string; dados: Buffer }[]): Buffer {
  const partes: Buffer[] = [], indice: Buffer[] = []; let onde = 0
  for (const { nome, dados: b } of l) {
    const n = Buffer.from(nome), z = deflateRawSync(b), c = crc32(b), h = Buffer.alloc(30), i = Buffer.alloc(46)
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x5c21, 12); h.writeUInt32LE(c, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(b.length, 22); h.writeUInt16LE(n.length, 26)
    i.writeUInt32LE(0x02014b50, 0); i.writeUInt16LE(20, 4); h.copy(i, 6, 4, 30); i.writeUInt32LE(onde, 42); partes.push(h, n, z); indice.push(i, n); onde += 30 + n.length + z.length
  }
  const t = Buffer.concat(indice), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(l.length, 8); f.writeUInt16LE(l.length, 10); f.writeUInt32LE(t.length, 12); f.writeUInt32LE(onde, 16)
  return Buffer.concat([...partes, t, f])
}
