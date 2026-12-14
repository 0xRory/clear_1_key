import { useCallback, useEffect, useRef, useState } from 'react'
import type { GetDemoPlan, Plan, PreviewPhoto } from './types'
import { getDemoPlan as defaultGetDemoPlan, isAbortError } from './services/demoPlanService'
import { toggleId } from './lib/progress'
import { withViewTransition } from './lib/motion'
import type { DecodeImage } from './lib/imageFile'
import { HomeScreen } from './components/HomeScreen'
import { PhotoInput } from './components/PhotoInput'
import { ResultScreen } from './components/ResultScreen'
import btn from './styles/buttons.module.css'
import s from './App.module.css'

/** 畫面狀態互斥：同一時間只會是其中一種 */
export type View =
  | { name: 'home' }
  | { name: 'preview'; photo: PreviewPhoto }
  | { name: 'loading' }
  | { name: 'error' }
  | { name: 'result'; plan: Plan }

const DEMO_ID: Plan['id'] = 'desk-01'

type Screen = 'home' | 'preview' | 'result'
const screenOf = (v: View): Screen => (v.name === 'preview' || v.name === 'result' ? v.name : 'home')

type Props = {
  getDemoPlan?: GetDemoPlan
  decodeImage?: DecodeImage
}

export default function App({ getDemoPlan = defaultGetDemoPlan, decodeImage }: Props) {
  const [view, setView] = useState<View>({ name: 'home' })
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set())
  const [focusTarget, setFocusTarget] = useState<{ id: string } | null>(null)

  // 每次請求都有編號；取消、重設或新請求後，舊回應一律忽略
  const requestSeq = useRef(0)
  const pending = useRef<AbortController | null>(null)

  // 只有換到不同畫面（首頁／預覽／結果）時才播放轉場；同畫面內的狀態切換直接更新
  const currentScreen = useRef<Screen>('home')
  const go = useCallback((next: View, focusId?: string) => {
    const update = () => {
      currentScreen.current = screenOf(next)
      setView(next)
      if (focusId) setFocusTarget({ id: focusId })
      if (focusId?.endsWith('-title')) window.scrollTo?.({ top: 0 })
    }
    if (screenOf(next) !== currentScreen.current) withViewTransition(update)
    else update()
  }, [])

  const cancelPending = useCallback(() => {
    requestSeq.current++
    pending.current?.abort()
    pending.current = null
  }, [])

  const loadDemo = useCallback(() => {
    if (pending.current) return // 載入中：不重複送出
    const controller = new AbortController()
    const seq = ++requestSeq.current
    pending.current = controller
    go({ name: 'loading' }, 'cancel-btn')

    getDemoPlan(DEMO_ID, controller.signal).then(
      (plan) => {
        if (seq !== requestSeq.current) return
        pending.current = null
        setChecked(new Set())
        go({ name: 'result', plan }, 'result-title')
      },
      (err: unknown) => {
        if (seq !== requestSeq.current) return
        pending.current = null
        if (isAbortError(err)) return
        go({ name: 'error' }, 'retry-btn')
      },
    )
  }, [getDemoPlan, go])

  const cancelLoading = () => {
    cancelPending()
    go({ name: 'home' }, 'demo-btn')
  }

  const backHome = () => go({ name: 'home' }, 'demo-btn')

  const restart = () => {
    cancelPending()
    setChecked(new Set())
    go({ name: 'home' }, 'home-title')
  }

  // 穩定的參照，讓 memo 過的結果頁元件在勾選時不必重繪圖片與用品區
  const toggleStep = useCallback((id: string) => setChecked((prev) => toggleId(prev, id)), [])

  // 私人照片只用 Object URL：更換、移除、離開預覽或關閉頁面時釋放
  const photoUrl = view.name === 'preview' ? view.photo.url : null
  useEffect(() => {
    if (!photoUrl) return
    const revoke = () => URL.revokeObjectURL(photoUrl)
    window.addEventListener('pagehide', revoke)
    return () => {
      window.removeEventListener('pagehide', revoke)
      revoke()
    }
  }, [photoUrl])

  // 卸載時取消進行中的請求
  useEffect(() => () => cancelPending(), [cancelPending])

  // 換畫面後把焦點移到合理位置
  useEffect(() => {
    if (!focusTarget) return
    const el = document.getElementById(focusTarget.id)
    el?.focus({ preventScroll: !focusTarget.id.endsWith('-btn') })
  }, [focusTarget])

  const photoInputFor = (photo: PreviewPhoto | null) => (
    <PhotoInput
      photo={photo}
      decodeImage={decodeImage}
      disabled={view.name === 'loading'}
      onSelect={(p) => go({ name: 'preview', photo: p }, 'preview-title')}
      onRemove={() => go({ name: 'home' }, 'home-title')}
      onUseDemo={loadDemo}
    />
  )

  return (
    <div className={s.app}>
      <header className={s.topbar}>
        <div className={s.topbarInner}>
          <span className={s.brand}>
            <img src="./favicon.svg" alt="" width={28} height={28} />
            一拍收好
          </span>
          {view.name === 'result' && (
            <button type="button" className={`${btn.ghost} ${btn.small}`} onClick={restart}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                <path
                  d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              重新開始
            </button>
          )}
        </div>
      </header>

      <main className={s.main}>
        {(view.name === 'home' || view.name === 'loading' || view.name === 'error') && (
          <HomeScreen
            status={view.name === 'home' ? 'idle' : view.name}
            onStartDemo={loadDemo}
            onCancel={cancelLoading}
            onRetry={loadDemo}
            onBack={backHome}
            photoInput={photoInputFor(null)}
          />
        )}

        {view.name === 'preview' && (
          <section className={s.previewScreen} aria-labelledby="preview-title">
            <h1 id="preview-title" className={s.previewTitle} tabIndex={-1}>
              你的桌面預覽
            </h1>
            {photoInputFor(view.photo)}
          </section>
        )}

        {view.name === 'result' && <ResultScreen plan={view.plan} checked={checked} onToggle={toggleStep} />}
      </main>

      <footer className={s.footer}>
        <p>
          模擬範圍：示範方案為固定資料（Mock API），非即時 AI 生成；自選照片只在本機預覽，不會上傳。
          勾選只代表介面操作，無法證明實際整理成效。
        </p>
      </footer>
    </div>
  )
}
