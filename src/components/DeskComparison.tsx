import { memo, useState } from 'react'
import type { Plan } from '../types'
import s from './DeskComparison.module.css'

type Side = 'before' | 'after'

type Props = { before: Plan['before']; after: Plan['after'] }

const LABEL: Record<Side, string> = { before: '整理前', after: '整理後' }

/**
 * 桌機：雙圖並排。手機：同一位置切換「整理前／整理後」，預設先看整理後。
 */
export const DeskComparison = memo(function DeskComparison({ before, after }: Props) {
  const [side, setSide] = useState<Side>('after')
  const images: Record<Side, Plan['before']> = { before, after }

  return (
    <section className={s.compare} aria-label="整理前後對照">
      <div className={s.toggle} role="group" aria-label="切換整理前後圖片">
        {(['before', 'after'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={s.toggleBtn}
            aria-pressed={side === key}
            onClick={() => setSide(key)}
          >
            {LABEL[key]}
          </button>
        ))}
      </div>

      <div className={s.frames}>
        {(['before', 'after'] as const).map((key) => (
          <figure
            key={key}
            className={`${s.figure} ${side === key ? s.active : ''}`}
            data-side={key}
            data-testid={`figure-${key}`}
          >
            <div className={s.imageWrap}>
              {key === 'after' && (
                // 開場動畫：整理後的圖從左往右「掃」過整理前的圖
                <img src={before.src} alt="" aria-hidden="true" width={800} height={560} className={s.underlay} />
              )}
              <img
                src={images[key].src}
                alt={images[key].alt}
                width={800}
                height={560}
                className={`${s.image} ${key === 'after' ? s.reveal : ''}`}
                decoding="async"
              />
              {key === 'after' && <span className={s.sweep} aria-hidden="true" />}
              <span className={s.tag} aria-hidden="true">
                概念插畫
              </span>
            </div>
            <figcaption className={s.caption}>
              <span className={`${s.dot} ${key === 'after' ? s.dotAfter : ''}`} aria-hidden="true" />
              {LABEL[key]}
              <span className="sr-only">（概念插畫）</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
})
