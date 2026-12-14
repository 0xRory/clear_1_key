import { flushSync } from 'react-dom'

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

/**
 * 用原生 View Transitions API 做換頁轉場（不需動畫套件）。
 * 不支援的瀏覽器、或使用者偏好減少動態時，直接同步更新。
 */
export function withViewTransition(update: () => void): void {
  if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}
