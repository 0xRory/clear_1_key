// 用 macOS 內建語音（美佳，zh_TW）為每一段旁白合成配音，
// 產生 demo/timings.json（舞台頁依此排程）與整條旁白音軌 demo/build/narration.wav。
// 執行：node scripts/build-demo-audio.mjs [語速，預設 200]
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const out = join(root, 'demo', 'build')
mkdirSync(out, { recursive: true })

const rate = process.argv[2] ?? '200'
const PAD = 0.8 // 每段旁白後的留白（秒）
const scenes = JSON.parse(readFileSync(join(root, 'demo', 'narration.json'), 'utf8'))

const timings = []
const parts = []
for (const scene of scenes) {
  const aiff = join(out, `${scene.id}.aiff`)
  execFileSync('say', ['-v', 'Meijia', '-r', rate, '-o', aiff, scene.speech ?? scene.text])
  const dur = Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', aiff]).toString(),
  )
  const duration = Math.ceil((dur + PAD) * 10) / 10
  // 補靜音到整段長度，確保音軌與畫面排程完全一致
  const wav = join(out, `${scene.id}.wav`)
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-i',
    aiff,
    '-af',
    `apad=whole_dur=${duration}`,
    '-ar',
    '48000',
    '-ac',
    '1',
    wav,
  ])
  parts.push(wav)
  timings.push({ id: scene.id, speech: Math.round(dur * 100) / 100, duration })
}

const list = join(out, 'parts.txt')
writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'))
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  list,
  '-c',
  'copy',
  join(out, 'narration.wav'),
])
writeFileSync(join(root, 'demo', 'timings.json'), JSON.stringify(timings, null, 2) + '\n')

const total = timings.reduce((s, t) => s + t.duration, 0)
for (const t of timings) console.log(`${t.id.padEnd(16)} ${t.duration.toFixed(1)}s`)
console.log(`總長 ${Math.floor(total / 60)} 分 ${Math.round(total % 60)} 秒`)
