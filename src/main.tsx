import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App'

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// 正式建置的 index.html 已含預先渲染的首頁：直接 hydrate，不重畫
if (container.hasChildNodes()) hydrateRoot(container, app)
else createRoot(container).render(app)
