// 把錄好的畫面（demo/build/raw.mp4）與旁白音軌合成為最終影片。
// 錄影開頭是一段全黑畫面；黑畫面結束的瞬間就是旁白第 0 秒，以此對齊音畫。
// 執行：node scripts/mux-demo-video.mjs
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const build = join(root, 'demo', 'build')
const raw = join(build, 'raw.mp4')
const audio = join(build, 'narration.wav')
const outDir = join(root, 'docs')
const out = join(outDir, 'D.一拍收好-成果展示.mp4')
mkdirSync(outDir, { recursive: true })

const detect = spawnSync('ffmpeg', ['-i', raw, '-vf', 'blackdetect=d=0.3:pix_th=0.05', '-an', '-f', 'null', '-'], {
  encoding: 'utf8',
})
const m = detect.stderr.match(/black_start:0(?:\.0+)? black_end:([\d.]+)/)
if (!m) throw new Error('找不到開頭的黑畫面，無法對齊音畫')
const start = Number(m[1])

const timings = JSON.parse(readFileSync(join(root, 'demo', 'timings.json'), 'utf8'))
const total = timings.reduce((s, t) => s + t.duration, 0)

execFileSync(
  'ffmpeg',
  [
    '-y',
    '-v',
    'error',
    '-ss',
    String(start),
    '-t',
    String(total),
    '-i',
    raw,
    '-i',
    audio,
    '-filter_complex',
    `[0:v]fps=30,scale=1920:1080:flags=lanczos,format=yuv420p,fade=t=in:st=0:d=0.4,fade=t=out:st=${total - 0.8}:d=0.8[v];` +
      `[1:a]afade=t=in:st=0:d=0.2,afade=t=out:st=${total - 0.8}:d=0.8,loudnorm=I=-16:TP=-1.5[a]`,
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '20',
    '-movflags',
    '+faststart',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ar',
    '48000',
    '-t',
    String(total),
    out,
  ],
  { stdio: 'inherit' },
)
console.log(`✔ 對齊點 ${start.toFixed(3)}s，輸出 ${out.replace(root + '/', '')}（${total.toFixed(1)} 秒）`)
