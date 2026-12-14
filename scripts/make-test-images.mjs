// 產生手測用圖片到 .manual-test/（已列入 .gitignore）
// 執行：npm run test-images
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

const dir = '.manual-test'
mkdirSync(dir, { recursive: true })

function png(w, h, [r, g, b]) {
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3).map((_, i) => [r, g, b][i % 3])])
  const raw = Buffer.concat(Array.from({ length: h }, () => row))
  const chunk = (type, data) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(td) >>> 0)
    return Buffer.concat([len, td, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const MiB10 = 10 * 1024 * 1024
const a = png(400, 300, [120, 160, 140])
const pad = (buf, size) => Buffer.concat([buf, Buffer.alloc(size - buf.length)])

const files = {
  'valid.png': a,
  'valid-2.png': png(300, 400, [200, 150, 110]),
  'exact-10MiB.png': pad(a, MiB10), // 合法邊界：剛好 10 MiB
  'over-10MiB.png': pad(a, MiB10 + 1), // 超出 1 byte
  'corrupt.png': Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from('not really an image'.repeat(20))]),
  'wrong-format.gif': Buffer.from('GIF89a' + '\0'.repeat(40)),
}
for (const [name, buf] of Object.entries(files)) {
  writeFileSync(`${dir}/${name}`, buf)
  console.log(`${name.padEnd(18)} ${buf.length} bytes`)
}
