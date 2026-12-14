import { useEffect, useState, type ReactNode } from 'react'
import { DEMO_PLAN } from '../data/demoPlan'
import btn from '../styles/buttons.module.css'
import s from './HomeScreen.module.css'

export type HomeStatus = 'idle' | 'loading' | 'error'

type Props = {
  status: HomeStatus
  onStartDemo: () => void
  onCancel: () => void
  onRetry: () => void
  onBack: () => void
  /** 「預覽我的照片」路徑（PhotoInput） */
  photoInput: ReactNode
}

// 進場動畫只在第一次開啟時播放；之後回到首頁交給換頁轉場處理
let introPlayed = false

export function HomeScreen({ status, onStartDemo, onCancel, onRetry, onBack, photoInput }: Props) {
  const [intro] = useState(() => !introPlayed)
  useEffect(() => {
    introPlayed = true
  }, [])

  return (
    <section className={`${s.hero} ${intro ? s.intro : ''}`} aria-labelledby="home-title">
      <div className={s.head}>
        <p className={s.eyebrow}>書桌整理・一次只做一步</p>
        <h1 id="home-title" className={s.title} tabIndex={-1}>
          桌面太亂，<span className={s.nowrap}>先收哪裡？</span>
        </h1>
        <p className={s.lead}>看一張書桌的整理前後對照，挑出現在就能動手的第一步。不用買東西也能完成。</p>
      </div>

      <figure className={s.thumb}>
        <div className={s.thumbImage}>
          <img
            src={DEMO_PLAN.before.src}
            alt="示範案例：堆滿紙張、線材和文具的凌亂書桌（概念插畫）"
            width={800}
            height={560}
          />
          <span className={s.badge}>概念插畫</span>
        </div>
        <figcaption className={s.thumbCaption}>示範案例：凌亂書桌</figcaption>
      </figure>

      <div className={s.actions}>
        {status === 'error' ? (
          <div className={s.errorCard} role="alert">
            <p className={s.errorTitle}>示範方案載入失敗</p>
            <p className={s.errorText}>請再試一次，或先返回首頁。</p>
            <div className={s.errorActions}>
              <button id="retry-btn" type="button" className={btn.primary} onClick={onRetry}>
                重試
              </button>
              <button type="button" className={btn.ghost} onClick={onBack}>
                返回
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className={s.demoPath}>
              <button
                id="demo-btn"
                type="button"
                className={`${btn.primary} ${s.mainBtn}`}
                onClick={onStartDemo}
                disabled={status === 'loading'}
                aria-busy={status === 'loading'}
              >
                {status === 'loading' && <span className={s.spinner} aria-hidden="true" />}
                看示範整理方案
                {status !== 'loading' && (
                  <svg
                    className={s.arrow}
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
              {status === 'loading' && (
                <div className={s.loadingRow}>
                  <p role="status" className={s.loadingText}>
                    正在載入示範方案…
                  </p>
                  <button id="cancel-btn" type="button" className={`${btn.ghost} ${btn.small}`} onClick={onCancel}>
                    取消
                  </button>
                </div>
              )}
            </div>
            <div className={s.divider} aria-hidden="true">
              <span>或</span>
            </div>
            {photoInput}
          </>
        )}
      </div>

      <ol className={s.how} aria-label="使用方式">
        <li>
          <span>1</span>看整理前後對照
        </li>
        <li>
          <span>2</span>勾選做得到的步驟
        </li>
        <li>
          <span>3</span>缺工具再看用品
        </li>
      </ol>
    </section>
  )
}
