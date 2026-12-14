import { describe, expect, it } from 'vitest'
import { computeProgress, toggleId } from './progress'
import { DEMO_PLAN } from '../data/demoPlan'

const steps = DEMO_PLAN.steps

describe('computeProgress', () => {
  it('從已勾選 ID 計算', () => {
    expect(computeProgress(steps, new Set())).toMatchObject({ done: 0, total: 4, complete: false })
    expect(computeProgress(steps, new Set(['papers', 'pens']))).toMatchObject({ done: 2, complete: false })
    expect(computeProgress(steps, new Set(['papers', 'cables', 'pens', 'clear']))).toMatchObject({
      done: 4,
      complete: true,
      nextStep: null,
    })
  })

  it('忽略不存在的 ID', () => {
    expect(computeProgress(steps, new Set(['papers', 'unknown'])).done).toBe(1)
  })

  it('下一步是第一個尚未勾選的步驟', () => {
    expect(computeProgress(steps, new Set(['papers'])).nextStep?.id).toBe('cables')
    expect(computeProgress(steps, new Set(['cables'])).nextStep?.id).toBe('papers')
  })
})

describe('toggleId', () => {
  it('勾選、反勾，且不重複計數', () => {
    let checked: Set<string> = new Set()
    checked = toggleId(checked, 'papers')
    checked = toggleId(checked, 'cables')
    expect(computeProgress(steps, checked).done).toBe(2)
    checked = toggleId(checked, 'cables')
    expect(computeProgress(steps, checked).done).toBe(1)
    checked = toggleId(checked, 'cables')
    expect(computeProgress(steps, checked).done).toBe(2)
  })

  it('不改動原本的集合', () => {
    const original = new Set(['papers'])
    toggleId(original, 'papers')
    expect(original.has('papers')).toBe(true)
  })
})
