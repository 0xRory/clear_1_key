// 建置後處理：
// 1. 用 SSR bundle 把首頁渲染成 HTML 放進 dist/index.html（首屏不必等 JS）
// 2. 把 CSS 內嵌成 <style>，移除一個阻擋渲染的請求
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')

const { render } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)
let html = readFileSync(join(dist, 'index.html'), 'utf8')

const appHtml = render()
if (!html.includes('<div id="root"></div>')) throw new Error('找不到 <div id="root"></div>')
html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)

const cssLink = /<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+\.css)"[^>]*>/
const match = html.match(cssLink)
if (match) {
  const css = readFileSync(join(dist, match[1]), 'utf8')
  html = html.replace(match[0], () => `<style>${css}</style>`)
}

writeFileSync(join(dist, 'index.html'), html)
rmSync(ssrDir, { recursive: true, force: true })
console.log(`✔ 預先渲染首頁 ${(appHtml.length / 1024).toFixed(1)} KB${match ? '，CSS 已內嵌' : ''}`)
