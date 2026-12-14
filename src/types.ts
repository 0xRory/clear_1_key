export type Step = { id: string; title: string; hint: string }

export type Supply = {
  stepId: string
  name: string
  /** 先用現有物品的替代方案 */
  alternative: string
  /** 什麼情況下才值得購買 */
  reason: string
  href: string
}

export type Plan = {
  id: 'desk-01'
  before: { src: string; alt: string }
  after: { src: string; alt: string }
  steps: Step[]
  supplies: Supply[]
}

export type GetDemoPlan = (id: Plan['id'], signal: AbortSignal) => Promise<Plan>

/** 使用者自選照片：只存在記憶體與 Object URL */
export type PreviewPhoto = { url: string; name: string; size: number }
