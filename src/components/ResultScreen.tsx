import type { Plan } from '../types'
import { DeskComparison } from './DeskComparison'
import { TaskChecklist } from './TaskChecklist'
import { SupplyList } from './SupplyList'
import s from './ResultScreen.module.css'

type Props = {
  plan: Plan
  checked: ReadonlySet<string>
  onToggle: (id: string) => void
}

export function ResultScreen({ plan, checked, onToggle }: Props) {
  return (
    <div className={s.result}>
      <header className={s.titleRow}>
        <h1 id="result-title" className={s.title} tabIndex={-1}>
          書桌整理方案
        </h1>
        <span className={s.badge}>示範案例・非即時 AI 生成</span>
      </header>

      <DeskComparison before={plan.before} after={plan.after} />
      <TaskChecklist steps={plan.steps} checked={checked} onToggle={onToggle} />
      <SupplyList supplies={plan.supplies} steps={plan.steps} />
    </div>
  )
}
