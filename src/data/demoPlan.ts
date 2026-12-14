import type { Plan } from '../types'
import beforeSrc from '../assets/desk-before.svg?inline'
import afterSrc from '../assets/desk-after.svg?inline'
import { SUPPLY_LINKS } from './links'

/** 唯一的固定示範案例：凌亂書桌 desk-01 */
export const DEMO_PLAN: Plan = {
  id: 'desk-01',
  before: {
    src: beforeSrc,
    alt: '整理前的書桌概念插畫：六張紙散落桌面，其中兩張蓋住鍵盤前方；四條線材在桌上交錯纏繞；四支筆散落各處，右側筆筒是空的。螢幕、檯燈、鍵盤、手機與馬克杯在原位。',
  },
  after: {
    src: afterSrc,
    alt: '整理後的同一張書桌：六張紙在左側疊成「待處理」和「歸檔」兩疊；三條常用線沿桌子後緣排好，一條備用線捲起放在螢幕右後方；四支筆收進右側筆筒；鍵盤前方清出可放筆記本的空間。螢幕、檯燈、鍵盤、手機與馬克杯位置不變。',
  },
  steps: [
    { id: 'papers', title: '集中散落文件', hint: '把紙張分成待處理和歸檔兩疊，移到左側。' },
    { id: 'cables', title: '整理充電線', hint: '常用線沿桌後緣排好，備用線捲起分開放。' },
    { id: 'pens', title: '收攏零散文具', hint: '把常用的筆放進右側現有杯子。' },
    { id: 'clear', title: '留出工作區', hint: '把鍵盤前方清空，確認放得下一本筆記本。' },
  ],
  supplies: [
    {
      stepId: 'papers',
      name: '直立文件架',
      alternative: '先用舊資料夾。',
      reason: '若文件常混在一起，再考慮直立文件架。',
      href: SUPPLY_LINKS.fileStand,
    },
    {
      stepId: 'cables',
      name: '魔鬼氈束帶',
      alternative: '先用現有束帶。',
      reason: '若要頻繁拆裝，再考慮可重複使用的魔鬼氈束帶。',
      href: SUPPLY_LINKS.velcroTie,
    },
  ],
}
