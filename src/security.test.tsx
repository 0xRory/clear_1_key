/**
 * 防護測試：對應 docs/AI使用與資安紀錄.md 的風險對照。
 * 走完「選私照 → 換圖 → 改看示範 → 勾選 → 展開用品」整段流程，
 * 驗證私照不會被儲存或送出、外連安全、模擬範圍有揭露。
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { createDemoPlanService } from './services/demoPlanService'

const instant = createDemoPlanService({ delayMs: 0 })

let spies: Record<string, ReturnType<typeof vi.fn>>

beforeEach(() => {
  let n = 0
  URL.createObjectURL = vi.fn(() => `blob:test/${++n}`)
  URL.revokeObjectURL = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo

  spies = {
    'localStorage/sessionStorage.setItem': vi.spyOn(Storage.prototype, 'setItem') as never,
    fetch: vi.fn(),
    'XMLHttpRequest.open': vi.spyOn(XMLHttpRequest.prototype, 'open') as never,
    sendBeacon: vi.fn(),
  }
  vi.stubGlobal('fetch', spies.fetch)
  Object.defineProperty(navigator, 'sendBeacon', { value: spies.sendBeacon, configurable: true })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function runFullFlow() {
  const user = userEvent.setup({ applyAccept: false })
  render(<App getDemoPlan={instant} decodeImage={() => Promise.resolve()} />)
  // 首頁與預覽頁各有自己的檔案輸入框，每次都重新查詢
  const input = () => screen.getByTestId('photo-file-input')
  await user.upload(input(), new File([new Uint8Array(64)], 'my-desk.jpg', { type: 'image/jpeg' }))
  await screen.findByText('my-desk.jpg')
  await user.upload(input(), new File([new Uint8Array(64)], 'my-desk-2.png', { type: 'image/png' }))
  await screen.findByText('my-desk-2.png')
  await user.click(screen.getByRole('button', { name: '改看示範書桌' }))
  await screen.findByRole('heading', { name: '書桌整理方案' })
  await user.click(screen.getByRole('checkbox', { name: '集中散落文件' }))
  await user.click(screen.getByText('還缺工具嗎？查看收納用品'))
  return user
}

describe('防護測試', () => {
  it('風險 1｜私照外洩：整段流程沒有寫入儲存空間、沒有任何網路送出', async () => {
    await runFullFlow()
    for (const [name, spy] of Object.entries(spies)) {
      expect(spy, `${name} 不應被呼叫`).not.toHaveBeenCalled()
    }
    expect(document.cookie).toBe('')
    // 結果頁不殘留私照
    expect(screen.queryByText(/my-desk/)).not.toBeInTheDocument()
    for (const img of screen.getAllByRole('img')) {
      expect(img.getAttribute('src') ?? '').not.toMatch(/^blob:/)
    }
  })

  it('風險 2｜外連被利用（反向分頁劫持／來源外洩）：只連白名單網域，且一律 noopener noreferrer', async () => {
    await runFullFlow()
    const links = screen.getAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
    for (const a of links) {
      const url = new URL(a.getAttribute('href')!)
      expect(url.protocol).toBe('https:')
      expect(url.hostname).toBe('shopee.tw')
      expect(url.pathname).toBe('/search')
      expect(a).toHaveAttribute('target', '_blank')
      expect(a.getAttribute('rel')?.split(' ').sort()).toEqual(['noopener', 'noreferrer'])
    }
  })

  it('風險 3｜誤導使用者以為是真 AI：首頁與結果頁都揭露模擬範圍', async () => {
    await runFullFlow()
    expect(screen.getByText('示範案例・非即時 AI 生成')).toBeInTheDocument()
    expect(screen.getByText(/非即時 AI 生成；自選照片只在本機預覽，不會上傳/)).toBeInTheDocument()
    expect(screen.getAllByText('概念插畫').length).toBeGreaterThanOrEqual(2)
  })
})
