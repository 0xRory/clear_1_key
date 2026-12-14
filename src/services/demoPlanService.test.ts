import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_DELAY_MS, DemoPlanError, createDemoPlanService, isAbortError, readFailOnceFlag } from './demoPlanService'
import { DEMO_PLAN } from '../data/demoPlan'

describe('createDemoPlanService', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('約 800 ms 後回傳固定案例', async () => {
    const get = createDemoPlanService()
    let plan: unknown
    void get('desk-01', new AbortController().signal).then((p) => (plan = p))
    await vi.advanceTimersByTimeAsync(DEMO_DELAY_MS - 1)
    expect(plan).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(plan).toEqual(DEMO_PLAN)
  })

  it('failOnce：第一次失敗，重試成功（不使用隨機）', async () => {
    const get = createDemoPlanService({ failOnce: true })
    const first = get('desk-01', new AbortController().signal)
    const firstAssert = expect(first).rejects.toBeInstanceOf(DemoPlanError)
    await vi.advanceTimersByTimeAsync(DEMO_DELAY_MS)
    await firstAssert

    const second = get('desk-01', new AbortController().signal)
    await vi.advanceTimersByTimeAsync(DEMO_DELAY_MS)
    await expect(second).resolves.toMatchObject({ id: 'desk-01' })
  })

  it('取消後以 AbortError 結束，不會再回傳方案', async () => {
    const get = createDemoPlanService()
    const controller = new AbortController()
    const onResolve = vi.fn()
    const p = get('desk-01', controller.signal).then(onResolve)
    controller.abort()
    await expect(p).rejects.toSatisfy(isAbortError)
    await vi.advanceTimersByTimeAsync(DEMO_DELAY_MS * 2)
    expect(onResolve).not.toHaveBeenCalled()
  })

  it('已取消的訊號直接拒絕', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(createDemoPlanService()('desk-01', controller.signal)).rejects.toSatisfy(isAbortError)
  })

  it('回傳複本，不會改到固定資料', async () => {
    const get = createDemoPlanService({ delayMs: 0 })
    const p = get('desk-01', new AbortController().signal)
    await vi.advanceTimersByTimeAsync(0)
    const plan = await p
    plan.steps[0]!.title = 'changed'
    expect(DEMO_PLAN.steps[0]!.title).toBe('集中散落文件')
  })
})

describe('readFailOnceFlag', () => {
  it('只在開發模式且 ?failOnce=1 時啟用', () => {
    expect(readFailOnceFlag('?failOnce=1', true)).toBe(true)
    expect(readFailOnceFlag('?failOnce=1', false)).toBe(false)
    expect(readFailOnceFlag('?failOnce=0', true)).toBe(false)
    expect(readFailOnceFlag('', true)).toBe(false)
  })
})
