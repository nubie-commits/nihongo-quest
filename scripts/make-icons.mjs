// Generates the PWA PNG icons with no image dependencies (raw PNG encoding via zlib).
// Design: cream background, rose "sun" circle, white quest-path dots across it.
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'

const BG = [0xff, 0xf8, 0xf0]
const SUN = [0xe1, 0x1d, 0x48]
const DOT = [0xff, 0xff, 0xff]

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

function render(size, sunRatio) {
  const S = 4 // supersampling for anti-aliased edges
  const c = size / 2
  const r = size * sunRatio
  const dots = [-0.5, 0, 0.5].map((t) => ({ x: c + t * r, y: c, rr: r * 0.13 }))
  const raw = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0]
      for (let sy = 0; sy < S; sy++)
        for (let sx = 0; sx < S; sx++) {
          const px = x + (sx + 0.5) / S
          const py = y + (sy + 0.5) / S
          let col = BG
          if ((px - c) ** 2 + (py - c) ** 2 <= r * r) col = SUN
          for (const d of dots) if ((px - d.x) ** 2 + (py - d.y) ** 2 <= d.rr * d.rr) col = DOT
          acc[0] += col[0]; acc[1] += col[1]; acc[2] += col[2]
        }
      const o = y * (size * 3 + 1) + 1 + x * 3
      raw[o] = acc[0] / (S * S); raw[o + 1] = acc[1] / (S * S); raw[o + 2] = acc[2] / (S * S)
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync('public/icons', { recursive: true })
writeFileSync('public/icons/icon-192.png', render(192, 0.36))
writeFileSync('public/icons/icon-512.png', render(512, 0.36))
// Maskable: keep the art inside the 80% safe zone.
writeFileSync('public/icons/icon-maskable-512.png', render(512, 0.28))
writeFileSync('public/icons/apple-touch-icon.png', render(180, 0.34))
console.log('icons written')
