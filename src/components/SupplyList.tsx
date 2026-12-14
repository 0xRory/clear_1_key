import { memo } from 'react'
import type { Step, Supply } from '../types'
import s from './SupplyList.module.css'

type Props = { supplies: Supply[]; steps: Step[] }

/**
 * 層級最低的「按需要再看」區塊：預設收合，先給現有物品替代方案，再給購買條件。
 * 外連只在點擊時另開分頁（蝦皮台灣搜尋結果頁）。
 */
export const SupplyList = memo(function SupplyList({ supplies, steps }: Props) {
  const stepIndex = (id: string) => steps.findIndex((st) => st.id === id)
  const coveredIds = new Set(supplies.map((x) => x.stepId))
  const noPurchaseSteps = steps.filter((st) => !coveredIds.has(st.id))

  return (
    <details className={s.details}>
      <summary className={s.summary}>
        <span>還缺工具嗎？查看收納用品</span>
        <svg className={s.chevron} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M6 9l6 6 6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>

      <div className={s.body}>
        <p className={s.intro}>先用家裡現有的東西，真的不夠用再買。</p>

        <ul className={s.list}>
          {supplies.map((item) => {
            const idx = stepIndex(item.stepId)
            const step = steps[idx]
            return (
              <li key={item.stepId + item.name} className={s.item}>
                <p className={s.step}>
                  對應步驟 {idx + 1}・{step?.title}
                </p>
                <dl className={s.dl}>
                  <div>
                    <dt>現有替代</dt>
                    <dd>{item.alternative}</dd>
                  </div>
                  <div>
                    <dt>何時再買</dt>
                    <dd>{item.reason}</dd>
                  </div>
                </dl>
                <a className={s.link} href={item.href} target="_blank" rel="noopener noreferrer">
                  到蝦皮搜尋{item.name} <span aria-hidden="true">↗</span>
                  <span className="sr-only">（另開新分頁）</span>
                </a>
              </li>
            )
          })}
        </ul>

        {noPurchaseSteps.length > 0 && (
          <p className={s.footnote}>
            「{noPurchaseSteps.map((st) => st.title).join('」「')}」用現有物品就能完成，不需另外購買。
          </p>
        )}
        <p className={s.footnote}>連結為蝦皮台灣的關鍵字搜尋結果頁，本頁不顯示價格、庫存，也沒有分潤。</p>
      </div>
    </details>
  )
})
