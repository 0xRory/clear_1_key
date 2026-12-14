import type React from 'react'
import type { Step } from '../types'
import { computeProgress } from '../lib/progress'
import s from './TaskChecklist.module.css'

type Props = {
  steps: Step[]
  checked: ReadonlySet<string>
  onToggle: (id: string) => void
}

export const COMPLETE_MESSAGE = '整理完成！桌面可以開始用了。'

export function TaskChecklist({ steps, checked, onToggle }: Props) {
  const { done, total, complete, nextStep } = computeProgress(steps, checked)
  const ratio = total === 0 ? 0 : done / total

  return (
    <section className={s.card} aria-labelledby="steps-title">
      <div className={s.sticky}>
        <div className={s.head}>
          <h2 id="steps-title" className={s.title}>
            照這四步動手整理
          </h2>
          <p className={s.count} role="status" aria-live="polite" aria-atomic="true">
            已完成{' '}
            <span key={done} className={s.bump}>
              {done}
            </span>
            ／{total}
          </p>
        </div>

        <div
          className={s.bar}
          role="progressbar"
          aria-label="整理進度"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={`已完成 ${done}／${total}`}
        >
          {/* 用 transform 縮放而非改寬度：只觸發合成，不重新排版 */}
          <span className={`${s.fill} ${complete ? s.fillDone : ''}`} style={{ transform: `scaleX(${ratio})` }} />
        </div>

        <div aria-live="polite">
          {complete ? (
            <p className={s.done}>
              <span className={s.burst} aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i} style={{ '--i': i } as React.CSSProperties} />
                ))}
              </span>
              <CheckIcon />
              {COMPLETE_MESSAGE}
            </p>
          ) : (
            nextStep && (
              <p className={s.next}>
                {done === 0 ? '從這一步開始：' : '下一步：'}
                <strong>{nextStep.title}</strong>
              </p>
            )
          )}
        </div>
      </div>

      <ol className={s.list}>
        {steps.map((step, index) => {
          const isChecked = checked.has(step.id)
          const titleId = `step-${step.id}-title`
          const hintId = `step-${step.id}-hint`
          return (
            <li key={step.id}>
              <label className={`${s.row} ${isChecked ? s.rowChecked : ''}`}>
                <input
                  type="checkbox"
                  className={s.checkbox}
                  checked={isChecked}
                  onChange={() => onToggle(step.id)}
                  aria-labelledby={titleId}
                  aria-describedby={hintId}
                />
                <span className={s.num} aria-hidden="true">
                  {index + 1}
                </span>
                <span className={s.text}>
                  <span id={titleId} className={s.stepTitle}>
                    {step.title}
                  </span>
                  <span id={hintId} className={s.hint}>
                    {step.hint}
                  </span>
                </span>
              </label>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function CheckIcon() {
  return (
    <svg className={s.checkIcon} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <circle className={s.checkCircle} cx="12" cy="12" r="11" fill="currentColor" />
      <path
        className={s.checkMark}
        pathLength={1}
        d="M7 12.5l3.2 3.2L17 9"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
