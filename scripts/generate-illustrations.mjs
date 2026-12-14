// 產生「整理前／整理後」兩張原創概念插畫（SVG）。
// 兩張圖共用同一組背景、桌面、螢幕、檯燈、鍵盤、手機、馬克杯、筆筒、延長線圖層；
// 只移動文件（6 張）、線材（4 條）、文具（4 支），數量保持一致。
// 執行：node scripts/generate-illustrations.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets')

const C = {
  wall: '#EFE6D8',
  wallShade: '#E7DCCB',
  floor: '#D8CAB4',
  deskTop: '#DDB892',
  deskEdge: '#B5835A',
  deskLeg: '#9C6F4A',
  paper: '#FFFDF8',
  paperLine: '#D9D1C3',
  paperStroke: '#CDBFA9',
  ink: '#2A2E2D',
  green: '#1F4D3A',
  green2: '#2F6B52',
  light: '#FFE7A8',
  plastic: '#F5F2EB',
  plasticStroke: '#BDB4A5',
}

const CABLE = { monitor: '#3A3F3D', lamp: '#2F6B52', charger: '#E07A5F', spare: '#7C9AB3' }
const PEN_COLORS = ['#E9B949', '#457B9D', '#D9634B', '#2A2E2D']

/* ---------- 共用圖層 ---------- */

const background = `
  <rect width="800" height="560" fill="${C.wall}"/>
  <rect y="470" width="800" height="90" fill="${C.floor}"/>
  <!-- 窗戶 -->
  <g>
    <rect x="48" y="36" width="150" height="112" rx="6" fill="#F8F3EA" stroke="#CDBFA9" stroke-width="4"/>
    <rect x="58" y="46" width="130" height="92" rx="2" fill="#DCE8E4"/>
    <path d="M123 46V138M58 92H188" stroke="#CDBFA9" stroke-width="4"/>
  </g>
  <!-- 掛畫 -->
  <g>
    <rect x="590" y="64" width="104" height="80" rx="4" fill="#F8F3EA" stroke="#C9B9A0" stroke-width="4"/>
    <path d="M600 132L628 100L648 118L664 104L684 132Z" fill="#9CB8A3"/>
    <circle cx="666" cy="86" r="8" fill="#E9B949"/>
  </g>`

const desk = `
  <rect x="44" y="488" width="22" height="72" fill="${C.deskLeg}"/>
  <rect x="734" y="488" width="22" height="72" fill="${C.deskLeg}"/>
  <path d="M40 300H760L790 470H10Z" fill="${C.deskTop}"/>
  <path d="M40 300H760L763 316H37Z" fill="#D2AA80"/>
  <path d="M10 470H790V492H10Z" fill="${C.deskEdge}"/>`

const lampLight = `<path d="M252 196L212 190L150 360L360 360Z" fill="${C.light}" opacity="0.38"/>`

const lamp = `
  <g>
    <ellipse cx="140" cy="322" rx="34" ry="9" fill="${C.green}"/>
    <path d="M140 318L162 215L222 178" fill="none" stroke="${C.green}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="162" cy="215" r="6" fill="${C.green2}"/>
    <path d="M205 158L264 178L252 202L196 188Z" fill="${C.green2}"/>
  </g>`

const monitor = `
  <g>
    <ellipse cx="400" cy="324" rx="56" ry="10" fill="#343938"/>
    <rect x="390" y="255" width="20" height="68" fill="#3A403E"/>
    <rect x="262" y="95" width="276" height="165" rx="10" fill="${C.ink}"/>
    <rect x="274" y="107" width="252" height="141" rx="4" fill="#4B6E61"/>
    <rect x="288" y="121" width="110" height="74" rx="4" fill="#E9E2D3"/>
    <rect x="296" y="131" width="70" height="6" rx="3" fill="#9CB8A3"/>
    <rect x="296" y="145" width="90" height="5" rx="2.5" fill="#CDBFA9"/>
    <rect x="296" y="156" width="80" height="5" rx="2.5" fill="#CDBFA9"/>
    <rect x="296" y="167" width="60" height="5" rx="2.5" fill="#CDBFA9"/>
    <rect x="410" y="121" width="102" height="44" rx="4" fill="#6E9182"/>
    <rect x="410" y="173" width="102" height="62" rx="4" fill="#5E8273"/>
  </g>`

const powerStrip = `
  <g>
    <path d="M748 312C770 306 780 290 790 278" fill="none" stroke="#3A3F3D" stroke-width="5" stroke-linecap="round"/>
    <rect x="672" y="304" width="78" height="17" rx="5" fill="${C.plastic}" stroke="${C.plasticStroke}" stroke-width="2"/>
    ${[683, 700, 717, 734].map((x) => `<rect x="${x - 4}" y="309" width="8" height="7" rx="2" fill="#8E8576"/>`).join('')}
  </g>`

const cupBack = `<ellipse cx="655" cy="334" rx="22" ry="6" fill="#4F6B58"/>`
const cupFront = `
  <path d="M633 334H677L673 384Q673 390 667 390H643Q637 390 637 384Z" fill="#9CB8A3"/>
  <path d="M633 334A22 6 0 0 0 677 334" fill="none" stroke="#7E9F88" stroke-width="3"/>`

const keyboard = `
  <g>
    <path d="M305 362H495L505 402H295Z" fill="${C.plastic}" stroke="${C.plasticStroke}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M309 372H491M306 382H494M303 392H497" stroke="#D5CEC1" stroke-width="3" stroke-dasharray="9 4"/>
  </g>
  <ellipse cx="548" cy="384" rx="13" ry="18" fill="${C.plastic}" stroke="${C.plasticStroke}" stroke-width="2"/>`

const phone = `
  <g transform="translate(612 425) rotate(-6)">
    <rect x="-16" y="-27" width="32" height="54" rx="6" fill="${C.ink}"/>
    <rect x="-12" y="-22" width="24" height="42" rx="3" fill="#557A6E"/>
  </g>`

const mug = `
  <g>
    <path d="M744 412C760 412 760 436 744 436" fill="none" stroke="#E2CFA8" stroke-width="6"/>
    <rect x="704" y="400" width="42" height="48" rx="6" fill="#F2E3C6"/>
    <rect x="704" y="416" width="42" height="8" fill="${C.green2}"/>
    <ellipse cx="725" cy="400" rx="21" ry="5" fill="#C89B6D"/>
  </g>`

/* ---------- 可移動物件 ---------- */

function paper(cx, cy, rot) {
  return `
  <g transform="translate(${cx} ${cy}) rotate(${rot})">
    <rect x="-36" y="-24" width="76" height="54" rx="2" fill="#6B4A2C" opacity="0.12"/>
    <rect x="-38" y="-27" width="76" height="54" rx="2" fill="${C.paper}" stroke="${C.paperStroke}" stroke-width="1.5"/>
    <path d="M-28 -15H24M-28 -6H28M-28 3H18M-28 12H26" stroke="${C.paperLine}" stroke-width="2.5" stroke-linecap="round"/>
  </g>`
}

function pen(cx, cy, rot, color) {
  return `
  <g transform="translate(${cx} ${cy}) rotate(${rot})">
    <rect x="-30" y="-1" width="64" height="8" rx="4" fill="#3B2A1A" opacity="0.12"/>
    <rect x="-32" y="-4" width="58" height="8" rx="4" fill="${color}"/>
    <path d="M26 -4L35 0L26 4Z" fill="#E8DCC6"/>
    <rect x="-24" y="-4" width="4" height="8" fill="#000" opacity="0.15"/>
  </g>`
}

function cable(d, color) {
  return `
  <path d="${d}" fill="none" stroke="#3B2A1A" stroke-opacity="0.12" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" transform="translate(1.5 2.5)"/>
  <path d="${d}" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`
}

function stickyLabel(x, y, text) {
  return `
  <g transform="translate(${x} ${y})">
    <rect x="-24" y="-10" width="48" height="20" rx="3" fill="#F6D77A"/>
    <text x="0" y="4.5" text-anchor="middle" font-size="12" font-weight="700" fill="#5A4513"
      font-family="'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif">${text}</text>
  </g>`
}

/* ---------- 整理前 ---------- */

const before = {
  title: '整理前：凌亂的書桌（概念插畫）',
  layers: [
    background,
    desk,
    lampLight,
    powerStrip,
    lamp,
    monitor,
    cupBack,
    cupFront,
    keyboard,
    phone,
    mug,
    // 6 張文件四散，其中兩張蓋住鍵盤前方
    paper(205, 395, -16),
    paper(115, 432, 9),
    paper(560, 352, 22),
    paper(300, 452, -10),
    paper(398, 440, 7),
    paper(482, 428, -24),
    // 4 條線材纏繞在桌面
    cable('M420 326C470 400 330 458 420 452C520 446 512 370 683 313', CABLE.monitor),
    cable('M170 324C200 420 330 340 300 430C282 482 600 380 700 313', CABLE.lamp),
    cable('M612 399C560 470 440 390 520 362C590 338 650 420 717 313', CABLE.charger),
    cable(
      'M215 352C250 330 290 372 262 392C236 410 214 376 246 364C282 350 300 404 268 418C246 428 232 410 240 400',
      CABLE.spare,
    ),
    // 4 支筆散落
    pen(470, 462, 18, PEN_COLORS[0]),
    pen(246, 336, -32, PEN_COLORS[1]),
    pen(590, 454, -8, PEN_COLORS[2]),
    pen(338, 422, 64, PEN_COLORS[3]),
  ],
}

/* ---------- 整理後 ---------- */

const stack = (cx, cy) => [paper(cx, cy + 6, 0), paper(cx + 1, cy + 2, -1.5), paper(cx, cy - 2, 1)].join('')

const after = {
  title: '整理後：同一張書桌（概念插畫）',
  layers: [
    background,
    desk,
    lampLight,
    // 常用線沿桌後緣排好（畫在物件之後方）
    cable('M420 322Q420 306 434 306H676Q683 306 683 312', CABLE.monitor),
    cable('M170 322Q170 302 184 302H693Q700 302 700 312', CABLE.lamp),
    cable('M612 400V318Q612 310 620 310H710Q717 310 717 314', CABLE.charger),
    powerStrip,
    lamp,
    monitor,
    // 備用線捲起，分開放在螢幕右後方
    `<g>
      <ellipse cx="560" cy="338" rx="22" ry="9" fill="none" stroke="${CABLE.spare}" stroke-width="4.5"/>
      <ellipse cx="560" cy="338" rx="15" ry="6" fill="none" stroke="${CABLE.spare}" stroke-width="4.5"/>
      <rect x="556" y="328" width="8" height="20" rx="2" fill="#2F6B52"/>
    </g>`,
    // 4 支筆收進右側原有筆筒
    cupBack,
    `<g stroke-linecap="round">
      <path d="M644 336L636 272" stroke="${PEN_COLORS[0]}" stroke-width="7"/>
      <path d="M653 336L652 266" stroke="${PEN_COLORS[1]}" stroke-width="7"/>
      <path d="M662 336L668 270" stroke="${PEN_COLORS[2]}" stroke-width="7"/>
      <path d="M670 336L682 280" stroke="${PEN_COLORS[3]}" stroke-width="7"/>
    </g>`,
    cupFront,
    keyboard,
    phone,
    mug,
    // 鍵盤前方清出筆記本空間
    `<g>
      <rect x="330" y="414" width="140" height="48" rx="5" fill="#2F6B52" fill-opacity="0.07" stroke="#2F6B52" stroke-width="2" stroke-dasharray="7 5"/>
      <text x="400" y="443" text-anchor="middle" font-size="13" fill="#2F6B52" font-weight="600"
        font-family="'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif">筆記本空間</text>
    </g>`,
    // 6 張文件分成兩疊移到左側
    stack(118, 424),
    stack(214, 428),
    stickyLabel(118, 395, '待處理'),
    stickyLabel(214, 399, '歸檔'),
  ],
}

/** 輸出前壓縮：移除註解、標籤間空白與多餘空格（圖片會內嵌進 JS／HTML，越小越好） */
function minify(svg) {
  return svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*(\/?>)/g, '$1')
    .trim()
}

function render({ title, layers }) {
  return minify(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560" role="img">
  <title>${title}</title>
  ${layers.join('\n')}
</svg>`)
}

writeFileSync(join(outDir, 'desk-before.svg'), render(before))
writeFileSync(join(outDir, 'desk-after.svg'), render(after))
console.log('✔ 已輸出 src/assets/desk-before.svg、src/assets/desk-after.svg')
