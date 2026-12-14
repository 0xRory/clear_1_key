import type { GetDemoPlan, Plan } from '../types'
import { DEMO_PLAN } from '../data/demoPlan'

export const DEMO_DELAY_MS = 800

export class DemoPlanError extends Error {
  constructor(message = '示範方案載入失敗') {
    super(message)
    this.name = 'DemoPlanError'
  }
}

function abortError(): DOMException {
  return new DOMException('已取消載入', 'AbortError')
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError'
}

type Options = {
  delayMs?: number
  /** 第一次呼叫模擬失敗，之後都成功（用於重現錯誤流程，不使用隨機） */
  failOnce?: boolean
  plans?: Record<Plan['id'], Plan>
}

/**
 * 模擬 API：只接收案例 ID 與取消訊號，絕不接收使用者檔案。
 * 不發出任何網路請求，正常路徑固定成功。
 */
export function createDemoPlanService({
  delayMs = DEMO_DELAY_MS,
  failOnce = false,
  plans = { 'desk-01': DEMO_PLAN },
}: Options = {}): GetDemoPlan {
  let shouldFail = failOnce

  return (id, signal) =>
    new Promise<Plan>((resolve, reject) => {
      if (signal.aborted) {
        reject(abortError())
        return
      }
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort)
        if (shouldFail) {
          shouldFail = false
          reject(new DemoPlanError())
          return
        }
        const plan = plans[id]
        if (!plan) {
          reject(new DemoPlanError(`找不到案例 ${id}`))
          return
        }
        // 回傳複本，避免畫面端意外改動固定資料
        resolve(structuredClone(plan))
      }, delayMs)

      function onAbort() {
        clearTimeout(timer)
        reject(abortError())
      }
      signal.addEventListener('abort', onAbort, { once: true })
    })
}

/** 開發模式下網址帶 ?failOnce=1 會讓第一次載入失敗 */
export function readFailOnceFlag(search: string, isDev: boolean): boolean {
  if (!isDev) return false
  return new URLSearchParams(search).get('failOnce') === '1'
}

export const getDemoPlan: GetDemoPlan = createDemoPlanService({
  failOnce: readFailOnceFlag(typeof window === 'undefined' ? '' : window.location.search, import.meta.env.DEV),
})
