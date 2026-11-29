import { useEffect, useId, useRef, useState, type TouchEvent } from 'react'
import type { AsayellRepository } from './repository'

const slides = [
  {
    title: 'ようこそ',
    text: 'アサエールは、誰かのエールで、朝を楽しみに変えるアプリです。',
  },
  {
    title: '名前を決めよう',
    text: 'プロフィールでアカウント名を設定しましょう。目標の登録に必要で、エールに表示される名前になります。',
  },
  {
    title: '夢・目標を登録する',
    text: 'がんばりたい目標と、起きる時刻を入力しましょう。',
    tip: 'すぐに試したいときは、起床時刻を1分後に設定すると、すぐエールが読めます',
  },
  {
    title: '応援リンクを共有する',
    text: '応援リンクを仲間に送りましょう。リンクを受け取った仲間がエールを書いてくれます。',
    tip: 'みんなの夢に公開すると、他の人からも応援が届きます',
  },
  {
    title: '翌朝、エールを読む',
    text: '起床時刻になったら、届いたエールを読みましょう。アンケートは任意で、答えなくてもエールを読めます。',
  },
]

export function Tutorial({ repository, onDismiss }: { repository: AsayellRepository; onDismiss: () => void }) {
  const [index, setIndex] = useState(0)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const titleId = useId()
  const slide = slides[index]
  const isLast = index === slides.length - 1

  useEffect(() => {
    const dialog = dialogRef.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  function dismiss() {
    repository.markTutorialSeen()
    dialogRef.current?.close()
    onDismiss()
  }

  function move(step: number) {
    setIndex((current) => Math.max(0, Math.min(slides.length - 1, current + step)))
  }

  function startSwipe(event: TouchEvent) {
    const touch = event.touches[0]
    touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
  }

  function endSwipe(event: TouchEvent) {
    const start = touchStart.current
    touchStart.current = null
    if (!start || event.touches.length !== 0) return

    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1)
  }

  return (
    <dialog
      ref={dialogRef}
      className="tutorial"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); dismiss() }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          move(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <div
        className="tutorial-slide"
        aria-live="polite"
        onTouchStart={startSwipe}
        onTouchEnd={endSwipe}
        onTouchCancel={() => { touchStart.current = null }}
      >
        <h2 id={titleId}>{slide.title}</h2>
        <p>{slide.text}</p>
        {slide.tip && <p className="tutorial-tip">{slide.tip}</p>}
      </div>
      <div className="tutorial-dots" role="img" aria-label={`${slides.length}枚中${index + 1}枚目`}>
        {slides.map(({ title }, position) => (
          <span key={title} data-current={position === index} />
        ))}
      </div>
      <div className="tutorial-actions">
        <button className="action secondary" type="button" onClick={dismiss}>スキップ</button>
        <button className="action" type="button" onClick={isLast ? dismiss : () => move(1)}>
          {isLast ? 'はじめる' : 'つぎへ'}
        </button>
      </div>
    </dialog>
  )
}
