import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { DEMO_PLAN } from './data/demoPlan'
import { createDemoPlanService } from './services/demoPlanService'
import type { GetDemoPlan, Plan } from './types'
import { MAX_IMAGE_BYTES } from './lib/imageFile'

/** 可手動控制何時回應的假服務；故意忽略取消訊號，用來驗證畫面端會丟棄過期回應 */
function deferredService() {
  const calls: { resolve: (p: Plan) => void; reject: (e: unknown) => void; id: string; signal: AbortSignal }[] = []
  const get: GetDemoPlan = (id, signal) =>
    new Promise<Plan>((resolve, reject) => {
      calls.push({ resolve, reject, id, signal })
    })
  return { get: vi.fn(get), calls }
}

const instant: GetDemoPlan = createDemoPlanService({ delayMs: 0 })

let created: string[]
let revoked: string[]

beforeEach(() => {
  created = []
  revoked = []
  let n = 0
  URL.createObjectURL = vi.fn(() => {
    const url = `blob:test/${++n}`
    created.push(url)
    return url
  })
  URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url))
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

afterEach(() => vi.restoreAllMocks())

const setupUser = () => userEvent.setup({ applyAccept: false })
const demoButton = () => screen.getByRole('button', { name: '看示範整理方案' })
// 數字獨立在 <span> 內（播放彈跳動畫），所以比對整段文字內容
const counter = () =>
  screen.getByText((_, el) => el?.tagName === 'P' && /^已完成 \d／4$/.test(el.textContent ?? '')).textContent

async function openResult(user = setupUser(), getDemoPlan: GetDemoPlan = instant) {
  render(<App getDemoPlan={getDemoPlan} decodeImage={() => Promise.resolve()} />)
  await user.click(demoButton())
  await screen.findByRole('heading', { name: '書桌整理方案', level: 1 })
  return user
}

describe('示範方案載入', () => {
  it('快速連按兩次只送出一次', async () => {
    const svc = deferredService()
    const user = setupUser()
    render(<App getDemoPlan={svc.get} />)
    const btn = demoButton()
    await user.dblClick(btn)
    expect(svc.get).toHaveBeenCalledTimes(1)
    expect(svc.calls[0]!.id).toBe('desk-01')
    expect(screen.getByRole('status')).toHaveTextContent('正在載入示範方案…')
    expect(btn).toBeDisabled()
  })

  it('載入中取消：送出取消訊號，之後的過期回應被忽略，仍停在首頁', async () => {
    const svc = deferredService()
    const user = setupUser()
    render(<App getDemoPlan={svc.get} />)
    await user.click(demoButton())
    await user.click(screen.getByRole('button', { name: '取消' }))

    expect(svc.calls[0]!.signal.aborted).toBe(true)
    // 即使服務無視取消、晚點仍回傳成功，也不能切到結果頁
    await act(async () => svc.calls[0]!.resolve(structuredClone(DEMO_PLAN)))
    expect(screen.getByRole('heading', { name: '桌面太亂，先收哪裡？' })).toBeInTheDocument()
    expect(screen.queryByText('書桌整理方案')).not.toBeInTheDocument()
    expect(demoButton()).toBeEnabled()
  })

  it('取消後過期的失敗回應也被忽略', async () => {
    const svc = deferredService()
    const user = setupUser()
    render(<App getDemoPlan={svc.get} />)
    await user.click(demoButton())
    await user.click(screen.getByRole('button', { name: '取消' }))
    await act(async () => svc.calls[0]!.reject(new Error('late failure')))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('首次失敗顯示錯誤，重試使用同一案例並成功，無須重新整理', async () => {
    const svc = vi.fn(createDemoPlanService({ delayMs: 0, failOnce: true }))
    const user = setupUser()
    render(<App getDemoPlan={svc} />)
    await user.click(demoButton())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('示範方案載入失敗')
    await user.click(within(alert).getByRole('button', { name: '重試' }))

    expect(await screen.findByRole('heading', { name: '書桌整理方案' })).toBeInTheDocument()
    expect(svc).toHaveBeenCalledTimes(2)
    expect(svc.mock.calls.map((c) => c[0])).toEqual(['desk-01', 'desk-01'])
  })

  it('錯誤時可返回首頁', async () => {
    const user = setupUser()
    render(<App getDemoPlan={createDemoPlanService({ delayMs: 0, failOnce: true })} />)
    await user.click(demoButton())
    await user.click(within(await screen.findByRole('alert')).getByRole('button', { name: '返回' }))
    expect(demoButton()).toBeEnabled()
  })
})

describe('結果頁', () => {
  it('標示示範案例，兩張圖都是示範素材並有替代文字', async () => {
    await openResult()
    expect(screen.getByText('示範案例・非即時 AI 生成')).toBeInTheDocument()
    expect(screen.getByAltText(/^整理前的書桌概念插畫/)).toHaveAttribute('src', DEMO_PLAN.before.src)
    expect(screen.getByAltText(/^整理後的同一張書桌/)).toHaveAttribute('src', DEMO_PLAN.after.src)
  })

  it('手機切換預設先看整理後', async () => {
    const user = await openResult()
    const after = screen.getByRole('button', { name: '整理後' })
    const before = screen.getByRole('button', { name: '整理前' })
    expect(after).toHaveAttribute('aria-pressed', 'true')
    await user.click(before)
    expect(before).toHaveAttribute('aria-pressed', 'true')
    expect(after).toHaveAttribute('aria-pressed', 'false')
  })

  it('進度：勾兩項、切圖、展開用品、全勾、再取消一項 → 2、2、2、4、3', async () => {
    const user = await openResult()
    const box = (name: string) => screen.getByRole('checkbox', { name })
    const seq: (string | null)[] = []

    await user.click(box('集中散落文件'))
    await user.click(box('整理充電線'))
    seq.push(counter())

    await user.click(screen.getByRole('button', { name: '整理前' }))
    seq.push(counter())

    await user.click(screen.getByText('還缺工具嗎？查看收納用品'))
    seq.push(counter())

    await user.click(box('收攏零散文具'))
    await user.click(box('留出工作區'))
    seq.push(counter())
    expect(screen.getByText('整理完成！桌面可以開始用了。')).toBeInTheDocument()

    await user.click(box('留出工作區'))
    seq.push(counter())
    expect(screen.queryByText('整理完成！桌面可以開始用了。')).not.toBeInTheDocument()

    expect(seq).toEqual(['已完成 2／4', '已完成 2／4', '已完成 2／4', '已完成 4／4', '已完成 3／4'])
    expect(screen.getByRole('progressbar', { name: '整理進度' })).toHaveAttribute('aria-valuenow', '3')
  })

  it('點整列文字也能勾選', async () => {
    const user = await openResult()
    await user.click(screen.getByText('把常用的筆放進右側現有杯子。'))
    expect(screen.getByRole('checkbox', { name: '收攏零散文具' })).toBeChecked()
    expect(counter()).toBe('已完成 1／4')
  })

  it('重新開始清空進度並回首頁，再次開啟為 0/4', async () => {
    const user = await openResult()
    await user.click(screen.getByRole('checkbox', { name: '集中散落文件' }))
    expect(counter()).toBe('已完成 1／4')

    await user.click(screen.getByRole('button', { name: '重新開始' }))
    expect(screen.getByRole('heading', { name: '桌面太亂，先收哪裡？' })).toBeInTheDocument()

    await user.click(demoButton())
    await screen.findByRole('heading', { name: '書桌整理方案' })
    expect(counter()).toBe('已完成 0／4')
    expect(screen.getByRole('checkbox', { name: '集中散落文件' })).not.toBeChecked()
  })

  it('用品區預設收合，外連為蝦皮搜尋並安全地另開分頁', async () => {
    const user = await openResult()
    const details = screen.getByText('還缺工具嗎？查看收納用品').closest('details')!
    expect(details).not.toHaveAttribute('open')
    await user.click(screen.getByText('還缺工具嗎？查看收納用品'))
    expect(details).toHaveAttribute('open')

    const fileStand = screen.getByRole('link', { name: /到蝦皮搜尋直立文件架/ })
    expect(fileStand).toHaveAttribute(
      'href',
      'https://shopee.tw/search?keyword=%E7%9B%B4%E7%AB%8B%E6%96%87%E4%BB%B6%E6%9E%B6',
    )
    expect(fileStand).toHaveAttribute('target', '_blank')
    expect(fileStand).toHaveAttribute('rel', 'noopener noreferrer')

    const velcro = screen.getByRole('link', { name: /到蝦皮搜尋魔鬼氈束帶/ })
    expect(decodeURIComponent(velcro.getAttribute('href')!)).toBe('https://shopee.tw/search?keyword=魔鬼氈束帶')
    expect(screen.getByText('先用舊資料夾。')).toBeInTheDocument()
    expect(screen.getByText('先用現有束帶。')).toBeInTheDocument()
    expect(screen.queryByText(/NT\$|\$\d|元/)).not.toBeInTheDocument()
  })
})

describe('自訂照片預覽', () => {
  const fileInput = () => screen.getByTestId('photo-file-input') as HTMLInputElement
  const png = (name = 'desk.png') => new File([new Uint8Array(16)], name, { type: 'image/png' })

  it('選檔前顯示隱私說明，選有效圖後顯示預覽與說明', async () => {
    const user = setupUser()
    render(<App getDemoPlan={instant} decodeImage={() => Promise.resolve()} />)
    expect(screen.getByText('照片只在這台裝置預覽，不會上傳或產生 AI 整理圖。')).toBeInTheDocument()

    await user.upload(fileInput(), png())
    expect(await screen.findByRole('heading', { name: '你的桌面預覽' })).toBeInTheDocument()
    expect(screen.getByAltText('你選擇的桌面照片（僅在本機預覽）')).toHaveAttribute('src', 'blob:test/1')
    expect(screen.getByText('照片只在這台裝置預覽，不會上傳或產生 AI 整理圖。')).toBeInTheDocument()
  })

  it('換圖釋放舊 URL；改看示範後私照被清除，結果頁只有示範素材', async () => {
    const svc = vi.fn(instant)
    const user = setupUser()
    render(<App getDemoPlan={svc} decodeImage={() => Promise.resolve()} />)

    await user.upload(fileInput(), png('a.png'))
    await screen.findByAltText('你選擇的桌面照片（僅在本機預覽）')
    await user.upload(fileInput(), png('b.png'))
    expect(await screen.findByText('b.png')).toBeInTheDocument()
    expect(revoked).toEqual(['blob:test/1'])

    await user.click(screen.getByRole('button', { name: '改看示範書桌' }))
    await screen.findByRole('heading', { name: '書桌整理方案' })
    expect(revoked).toEqual(['blob:test/1', 'blob:test/2'])

    // 服務只收到案例 ID 與取消訊號，沒有檔案
    expect(svc).toHaveBeenCalledWith('desk-01', expect.any(AbortSignal))
    expect(svc.mock.calls[0]).toHaveLength(2)

    const srcs = screen.getAllByRole('img').map((img) => img.getAttribute('src'))
    expect(srcs.some((s) => s?.startsWith('blob:'))).toBe(false)
  })

  it('移除照片回首頁並釋放 URL', async () => {
    const user = setupUser()
    render(<App getDemoPlan={instant} decodeImage={() => Promise.resolve()} />)
    await user.upload(fileInput(), png())
    await user.click(await screen.findByRole('button', { name: '移除照片' }))
    expect(screen.getByRole('heading', { name: '桌面太亂，先收哪裡？' })).toBeInTheDocument()
    expect(revoked).toEqual(['blob:test/1'])
  })

  it('格式不符：顯示原因，可重選同一檔案', async () => {
    const user = setupUser()
    render(<App getDemoPlan={instant} decodeImage={() => Promise.resolve()} />)
    const gif = new File(['GIF89a'], 'a.gif', { type: 'image/gif' })
    await user.upload(fileInput(), gif)
    expect(await screen.findByRole('alert')).toHaveTextContent('格式不支援')
    expect(fileInput().value).toBe('')
    await user.upload(fileInput(), gif)
    expect(await screen.findByRole('alert')).toHaveTextContent('格式不支援')
  })

  it('超過 10 MiB 1 byte 拒絕；剛好 10 MiB 可預覽', async () => {
    const user = setupUser()
    render(<App getDemoPlan={instant} decodeImage={() => Promise.resolve()} />)
    const over = png('over.png')
    Object.defineProperty(over, 'size', { value: MAX_IMAGE_BYTES + 1 })
    await user.upload(fileInput(), over)
    expect(await screen.findByRole('alert')).toHaveTextContent('照片太大')

    const exact = png('exact.png')
    Object.defineProperty(exact, 'size', { value: MAX_IMAGE_BYTES })
    await user.upload(fileInput(), exact)
    expect(await screen.findByRole('heading', { name: '你的桌面預覽' })).toBeInTheDocument()
  })

  it('損毀圖片顯示無法讀取，且釋放暫時 URL', async () => {
    const user = setupUser()
    render(<App getDemoPlan={instant} decodeImage={() => Promise.reject(new Error('corrupt'))} />)
    await user.upload(fileInput(), png())
    expect(await screen.findByRole('alert')).toHaveTextContent('無法讀取這張照片')
    expect(revoked).toEqual(created)
  })

  it('預覽中換成無效圖：保留原照片並顯示原因', async () => {
    const user = setupUser()
    render(<App getDemoPlan={instant} decodeImage={() => Promise.resolve()} />)
    await user.upload(fileInput(), png('good.png'))
    await screen.findByText('good.png')
    await user.upload(fileInput(), new File(['x'], 'bad.gif', { type: 'image/gif' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('格式不支援')
    expect(screen.getByText('good.png')).toBeInTheDocument()
    expect(revoked).toEqual([])
  })

  it('取消選檔保留原狀', async () => {
    const user = setupUser()
    render(<App getDemoPlan={instant} decodeImage={() => Promise.resolve()} />)
    await user.upload(fileInput(), [])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '桌面太亂，先收哪裡？' })).toBeInTheDocument()
  })
})
