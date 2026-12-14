import type { Step } from '../types'

export type Progress = { done: number; total: number; complete: boolean; nextStep: Step | null }

/** 進度只從「已勾選 ID」即時計算：忽略不存在的 ID、重複不會多算 */
export function computeProgress(steps: Step[], checked: ReadonlySet<string>): Progress {
  const done = steps.filter((s) => checked.has(s.id)).length
  const total = steps.length
  return {
    done,
    total,
    complete: total > 0 && done === total,
    nextStep: steps.find((s) => !checked.has(s.id)) ?? null,
  }
}

export function toggleId(checked: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(checked)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}
