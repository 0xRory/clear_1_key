import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'

/** 建置時預先渲染首頁 HTML（SSG），讓首屏不必等 JS 下載與執行 */
export function render(): string {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
