import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import type { PreviewPhoto } from '../types'
import {
  ACCEPT_ATTR,
  REJECT_MESSAGES,
  decodeWithImageElement,
  loadPreviewImage,
  type DecodeImage,
} from '../lib/imageFile'
import btn from '../styles/buttons.module.css'
import s from './PhotoInput.module.css'

export const PRIVACY_NOTE = '照片只在這台裝置預覽，不會上傳或產生 AI 整理圖。'

type Props = {
  photo: PreviewPhoto | null
  onSelect: (photo: PreviewPhoto) => void
  onRemove: () => void
  onUseDemo: () => void
  disabled?: boolean
  decodeImage?: DecodeImage
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * 自訂照片：原生檔案選擇器（手機可選相簿或拍照），只在本機預覽。
 * 沒有照片時顯示「預覽我的照片」；有照片時顯示預覽與更換／移除／改看示範。
 */
export function PhotoInput({
  photo,
  onSelect,
  onRemove,
  onUseDemo,
  disabled,
  decodeImage = decodeWithImageElement,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const token = useRef(0)
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const noteId = useId()
  const errorId = useId()

  // 離開畫面時讓進行中的檢查失效（結果會被釋放，不會被採用）
  useEffect(() => () => void token.current++, [])

  const openPicker = () => inputRef.current?.click()

  async function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]
    // 清空 value，讓使用者能重新選同一個檔案
    input.value = ''
    if (!file) return // 取消選檔：保留原狀

    const current = ++token.current
    setChecking(true)
    setError(null)
    const result = await loadPreviewImage(file, decodeImage)
    if (current !== token.current) {
      if (result.ok) URL.revokeObjectURL(result.url)
      return
    }
    setChecking(false)
    if (!result.ok) {
      setError(REJECT_MESSAGES[result.reason])
      return
    }
    onSelect({ url: result.url, name: file.name, size: file.size })
  }

  const fileInput = (
    <input
      ref={inputRef}
      className="sr-only"
      type="file"
      accept={ACCEPT_ATTR}
      tabIndex={-1}
      aria-hidden="true"
      onChange={handleChange}
      data-testid="photo-file-input"
    />
  )

  const errorBox = error && (
    <div id={errorId} className={s.error} role="alert">
      <strong>{error}</strong>
      <span>可以重新選擇同一張或另一張照片。</span>
    </div>
  )

  const checkingText = checking && (
    <p className={s.checking} role="status">
      正在檢查照片…
    </p>
  )

  if (!photo) {
    return (
      <div className={s.picker}>
        {fileInput}
        <button
          type="button"
          className={btn.secondary}
          onClick={openPicker}
          disabled={disabled || checking}
          aria-describedby={error ? `${noteId} ${errorId}` : noteId}
        >
          <CameraIcon />
          預覽我的照片
        </button>
        <p id={noteId} className={s.note}>
          <LockIcon />
          {PRIVACY_NOTE}
        </p>
        {checkingText}
        {errorBox}
      </div>
    )
  }

  return (
    <div className={s.preview}>
      {fileInput}
      <figure className={s.figure}>
        <img src={photo.url} alt="你選擇的桌面照片（僅在本機預覽）" className={s.photo} />
        <figcaption className={s.caption}>
          <span className={s.fileName}>{photo.name}</span>
          <span>{formatSize(photo.size)}</span>
        </figcaption>
      </figure>

      <div className={s.side}>
        <p className={s.notice}>
          <LockIcon />
          {PRIVACY_NOTE}
        </p>
        <p className={s.explain}>目前只提供示範書桌的整理方案。你可以對照自己的桌面，照著同樣的四個步驟整理。</p>
        <div className={s.actions}>
          <button type="button" className={`${btn.primary} ${btn.block}`} onClick={onUseDemo}>
            改看示範書桌
          </button>
          <div className={s.row}>
            <button type="button" className={btn.secondary} onClick={openPicker} disabled={checking}>
              更換照片
            </button>
            <button type="button" className={btn.ghost} onClick={onRemove}>
              移除照片
            </button>
          </div>
        </div>
        {checkingText}
        {errorBox}
      </div>
    </div>
  )
}

function LockIcon() {
  return (
    <svg className={s.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg className={s.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
