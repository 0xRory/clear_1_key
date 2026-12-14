# 一拍收好｜書桌整理方案 MVP

桌面堆滿紙張和線材，卻不知道先收哪裡？這個 MVP 用一張示範書桌的**整理前後對照**，讓使用者看懂差異、勾選第一個做得到的動作。**完全不買東西也能走完整個流程。**

> **模擬範圍**
> - 整理方案是**固定的示範資料**（Mock API，延遲約 800 ms），**非即時 AI 生成**。
> - 前後圖是專案自繪的**原創概念插畫**，不是照片，也不是 AI 生成圖。
> - 「預覽我的照片」**只在本機預覽**，不會上傳、不會儲存，也不會產生整理圖。
> - 勾選只代表介面操作，無法證明真實整理成效。
> - 不包含登入、雲端、歷史紀錄、後端、真實 AI、購物車、比價或追蹤 SDK。

## 快速開始

需求：Node.js 22.12 以上（建議 24 或 26；開發時使用 Node 26.15、npm 11）。

```bash
npm install
npm run dev          # http://localhost:5173
```

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發伺服器 |
| `npm test` | 單次執行全部自動化測試（Vitest + React Testing Library） |
| `npm run typecheck` | TypeScript strict 型別檢查 |
| `npm run build` | 型別檢查、建置，並預先渲染首頁，輸出靜態網站至 `dist/` |
| `npm run preview` | 在本機預覽 `dist/` 的建置結果 |
| `npm run test-images` | 產生手測用圖片到 `.manual-test/` |
| `npm run illustrations` | 由腳本重新產生前後對照插畫 |

`dist/` 使用相對路徑（`base: './'`），可直接放在任何靜態主機或子目錄。

## 操作流程

1. **首頁**：主標「桌面太亂，先收哪裡？」、示範書桌縮圖，以及兩條分開的路徑：
   - **看示範整理方案**：呼叫模擬服務。載入中按鈕會停用，避免重複送出，可隨時取消。
   - **預覽我的照片**：使用原生檔案選擇器，手機可選相簿或拍照。
2. **照片預覽**：可更換、移除，或「改看示範書桌」。切換到示範後會立即清除私人照片，結果頁兩張圖都是示範素材。
3. **書桌整理方案**：
   - 桌機兩張圖並排；手機用「整理前／整理後」切換同一個位置的圖片，預設先看整理後。
   - 四個步驟使用原生 checkbox，整列都可以點。進度依已勾選的 ID 即時計算。
   - 「還缺工具嗎？查看收納用品」預設收合，先列現有物品的替代方案，再說明什麼情況值得購買。
   - 右上角「重新開始」會清空進度並回到首頁；重新整理頁面也會重置。

## 錯誤與邊界重現

| 情境 | 重現方式 | 預期 |
| --- | --- | --- |
| 載入失敗 | 開發模式開啟 `http://localhost:5173/?failOnce=1`，按「看示範整理方案」 | 第一次顯示「示範方案載入失敗」，按「重試」後成功，不必重新整理 |
| 取消載入 | 按示範按鈕後立刻按「取消」 | 停在首頁；稍晚回來的回應會被丟棄 |
| 檔案驗證 | 執行 `npm run test-images`，再從 `.manual-test/` 選檔 | 見下表 |

| 檔案 | 預期 |
| --- | --- |
| `valid.png`、`valid-2.png` | 可預覽、可互相更換 |
| `exact-10MiB.png`（10,485,760 bytes） | 正好在上限，可以預覽 |
| `over-10MiB.png`（多 1 byte） | 照片太大：請選擇 10 MB 以內的圖片 |
| `wrong-format.gif` | 格式不支援：請選擇 JPEG、PNG 或 WebP 圖片 |
| `corrupt.png`（MIME 正確但無法解碼） | 無法讀取這張照片，檔案可能已損毀 |

每次錯誤後都可以重新選擇同一個檔案。取消選檔會保留原本的狀態。在預覽中換成無效圖片時，原本的照片會保留。

`?failOnce=1` 只在開發模式生效，正式建置會忽略這個參數。

## 隱私設計

- 照片只存在記憶體中，透過 `URL.createObjectURL` 顯示。更換、移除、切到示範、離開預覽及 `pagehide` 時都會 `revokeObjectURL`。解碼失敗的暫時 URL 也會立即釋放。
- 不寫入 localStorage、IndexedDB、Cookie 或任何紀錄，也不會送往外部服務。
- 模擬服務的介面是 `getDemoPlan(id, signal)`，只接收案例 ID 與取消訊號，**型別上就無法傳入檔案**。

## 架構

```
src/
├─ App.tsx                    # 頁面狀態機：home / preview / loading / error / result（互斥）
├─ types.ts                   # Step、Supply、Plan、GetDemoPlan
├─ data/
│  ├─ demoPlan.ts             # 唯一的固定案例 desk-01（步驟、用品、替代文字）
│  └─ links.ts                # 外部連結集中管理（蝦皮搜尋網址，中文關鍵字做 URL 編碼）
├─ services/demoPlanService.ts# Mock API：800 ms、AbortSignal、failOnce
├─ lib/
│  ├─ imageFile.ts            # MIME／大小／解碼驗證與 Object URL 生命週期
│  └─ progress.ts             # 進度計算（純函式）
├─ components/
│  ├─ HomeScreen.tsx          # 首頁與載入、錯誤狀態
│  ├─ PhotoInput.tsx          # 選檔、驗證、預覽、更換、移除
│  ├─ ResultScreen.tsx
│  ├─ DeskComparison.tsx      # 前後對照（桌機並排／手機切換）
│  ├─ TaskChecklist.tsx       # 四步驟與進度
│  └─ SupplyList.tsx          # 收納用品（預設收合）
└─ assets/desk-{before,after}.svg
```

- 狀態放在元件本地，不使用全域 store。每次請求都有序號；取消、重新開始或發出新請求後，舊回應無論成功或失敗都會被忽略。
- 技術：Vite、React 19、TypeScript strict（含 `noUncheckedIndexedAccess`）、CSS Modules。

## 素材來源

`src/assets/desk-before.svg` 與 `desk-after.svg` 是本專案用 `scripts/generate-illustrations.mjs` 繪製的**原創向量插畫**，沒有使用外部圖片或字型。

- 兩張圖共用同一組背景、桌面、螢幕、檯燈、鍵盤、滑鼠、手機、馬克杯、筆筒與延長線圖層，視角與比例完全相同（800×560）。
- 只移動可整理的物品，**數量保持一致**：文件 6 張、線材 4 條、筆 4 支。
- 兩張圖在輸出時會先壓縮，建置時再內嵌進 JS／HTML。頁面載入後即使斷網，也能完整示範。

## 效能

量測條件：正式建置、Chrome 手機模擬（360×740）、Slow 4G、CPU 降速 4 倍，冷快取載入首頁。

| 指標 | 優化前 | 優化後 |
| --- | --- | --- |
| LCP | 2127 ms | **1219 ms**（−43%） |
| 其中 render delay | 1561 ms | 653 ms |
| CLS | 0.00 | 0.00 |
| 阻擋渲染的請求 | CSS 檔 | 無 |

做法：

- **建置時預先渲染首頁（SSG）**：`npm run build` 會用 `src/entry-server.tsx` 把首頁渲染成 HTML 放進 `dist/index.html`，瀏覽器不用等 JS 就能畫出首屏，之後再由 `hydrateRoot` 接手（見 `scripts/prerender.mjs`）。
- **CSS 內嵌**進 HTML，少一個阻擋渲染的請求。
- **插畫壓縮後內嵌**，不需要額外請求圖片；頁面載入後即使斷網也能完整示範。
- **動畫只動 `transform`／`opacity`／`clip-path`**。進度條用 `scaleX` 取代改寬度，避免重新排版；捲動中的頁首不用 `backdrop-filter`。
- 結果頁的圖片區與用品區用 `memo` 包起來，`onToggle` 保持穩定參照，勾選時只重繪清單。
- 不使用任何動畫套件。所有動畫都是 CSS 加原生 View Transitions API，不增加 JS 體積。

## 動畫

| 位置 | 效果 |
| --- | --- |
| 換頁 | View Transitions API 淡出／浮入，頁首固定不動；不支援的瀏覽器直接切換 |
| 首次開啟 | 按鈕區與步驟說明依序浮上。標題和縮圖刻意不做淡入，避免拖慢 LCP |
| 結果頁開場 | 整理後的圖從左往右「掃」過整理前的圖，交界有一道光 |
| 手機前後切換 | 選取塊滑動、圖片交叉淡入淡出 |
| 勾選步驟 | 編號彈跳、整列換色、完成數字跳動、進度條平滑前進 |
| 全部完成 | 勾勾描線、彩點散開、進度條掃光 |
| 用品區 | 平滑展開（Chrome 131+ 的 `::details-content`，其他瀏覽器直接展開） |
| 按鈕與連結 | 箭頭位移、按壓縮放、懸停陰影 |

系統開啟「減少動態效果」（`prefers-reduced-motion`）時，所有動畫、延遲與換頁轉場都會關閉，畫面直接呈現最終狀態。

## 無障礙與 RWD

- 360px 寬沒有橫向捲動；觸控區至少 44px；第一個步驟在 360×740 手機的首屏內可見。
- 全程可以只用鍵盤操作，`:focus-visible` 焦點框清楚可見。換畫面後焦點會移到新頁標題或下一個合理的按鈕。
- 進度與載入狀態使用 `role="status"`（aria-live），錯誤使用 `role="alert"`。前後圖都有描述差異的替代文字。
- 支援 `prefers-reduced-motion`。

## 外部連結

| 用品 | 連結 | 驗證狀態 |
| --- | --- | --- |
| 直立文件架 | `https://shopee.tw/search?keyword=%E7%9B%B4%E7%AB%8B%E6%96%87%E4%BB%B6%E6%9E%B6` | 2026-12-14 已實測：HTTP 200；在瀏覽器點擊後另開分頁，`window.opener` 為 `null`，返回原分頁進度保留。自動化瀏覽器被蝦皮導向流量驗證頁，**搜尋結果頁內容未經人眼確認** |
| 魔鬼氈束帶 | `https://shopee.tw/search?keyword=%E9%AD%94%E9%AC%BC%E6%B0%88%E6%9D%9F%E5%B8%B6` | 2026-12-14 已實測：HTTP 200。未在瀏覽器實際點擊 |

連結只是關鍵字搜尋頁，不是經過核對的單品頁。介面不顯示價格、庫存或分潤，也只在使用者點擊時另開分頁（`rel="noopener noreferrer"`）。

## 成果展示影片與 AI 使用紀錄

- **展示影片**：`docs/D.一拍收好-成果展示.mp4`，長 3 分 48 秒，1920×1080，附中文配音與字幕。內容依序是核心流程、異常處理、最有價值的設計、尚未解決的問題。
- **AI 使用與資安紀錄**：`docs/C.AI使用與資安紀錄.md`。

影片畫面是真實 App 的操作錄影。`demo/stage.html` 用 iframe 載入 App，依旁白時間軸自動操作；畫面上的游標與字幕由舞台頁繪製。因為瀏覽器的原生檔案選擇器無法自動點選，選照片的步驟以程式送入檔案，畫面上會標示「模擬選取」。

重製方式（需要 macOS 的 `say` 與 ffmpeg）：

1. 執行 `npm run demo:audio`。這會依 `demo/narration.json` 合成配音（美佳，zh_TW），並產生時間軸 `demo/timings.json`。
2. 執行 `npm run dev`，開啟 `/demo/stage.html`，把視窗調成 16:9。
3. 呼叫 `prepareDemo()`，開始錄影後再呼叫 `runDemo()`，錄影存成 `demo/build/raw.mp4`。
4. 執行 `npm run demo:video`。腳本會以開頭黑畫面結束的時間點對齊音畫，輸出影片。

## 試用觀察建議

本專案沒有接任何追蹤工具。實測時請由觀察者記錄：

1. 是否看懂第一步該做什麼
2. 是否實際動手整理
3. 是否點開商品連結
