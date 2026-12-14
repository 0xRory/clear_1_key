import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_IMAGE_BYTES, checkImageFile, loadPreviewImage } from './imageFile'

describe('checkImageFile', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('接受 %s', (type) => {
    expect(checkImageFile({ type, size: 1024 })).toBeNull()
  })

  it.each(['image/gif', 'image/heic', 'application/pdf', 'text/plain', ''])('拒絕格式 "%s"', (type) => {
    expect(checkImageFile({ type, size: 1024 })).toBe('type')
  })

  it('10 MiB 剛好在邊界內，可接受', () => {
    expect(MAX_IMAGE_BYTES).toBe(10_485_760)
    expect(checkImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES })).toBeNull()
  })

  it('超出 10 MiB 1 byte 即拒絕', () => {
    expect(checkImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 })).toBe('size')
  })

  it('格式錯誤優先於大小', () => {
    expect(checkImageFile({ type: 'image/gif', size: MAX_IMAGE_BYTES + 1 })).toBe('type')
  })
})

describe('loadPreviewImage', () => {
  let created: string[]
  let revoked: string[]

  beforeEach(() => {
    created = []
    revoked = []
    let n = 0
    URL.createObjectURL = vi.fn(() => {
      const url = `blob:test/${++n}`
      created.push(url)
      return url
    })
    URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url))
  })

  afterEach(() => vi.restoreAllMocks())

  const png = (bytes = 8) => new File([new Uint8Array(bytes)], 'desk.png', { type: 'image/png' })

  it('可解碼的圖片回傳 Object URL，且不提前釋放', async () => {
    const result = await loadPreviewImage(png(), () => Promise.resolve())
    expect(result).toEqual({ ok: true, url: 'blob:test/1' })
    expect(revoked).toEqual([])
  })

  it('損毀圖片回報 decode，並立即釋放 URL', async () => {
    const result = await loadPreviewImage(png(), () => Promise.reject(new Error('bad')))
    expect(result).toEqual({ ok: false, reason: 'decode' })
    expect(revoked).toEqual(created)
  })

  it('格式不符時不建立 Object URL、不嘗試解碼', async () => {
    const decode = vi.fn(() => Promise.resolve())
    const gif = new File(['GIF89a'], 'a.gif', { type: 'image/gif' })
    expect(await loadPreviewImage(gif, decode)).toEqual({ ok: false, reason: 'type' })
    expect(decode).not.toHaveBeenCalled()
    expect(created).toEqual([])
  })

  it('過大檔案不建立 Object URL', async () => {
    const big = png()
    Object.defineProperty(big, 'size', { value: MAX_IMAGE_BYTES + 1 })
    expect(await loadPreviewImage(big, () => Promise.resolve())).toEqual({ ok: false, reason: 'size' })
    expect(created).toEqual([])
  })

  it('0 byte 檔案視為無法讀取', async () => {
    expect(await loadPreviewImage(png(0), () => Promise.resolve())).toEqual({ ok: false, reason: 'decode' })
  })
})
