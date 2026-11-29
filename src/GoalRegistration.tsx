import { Link, useNavigate } from 'react-router'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { goalLimits, isValidRegistration, nextWakeAt } from './registrationFields'
import { defaultGoalCategory, goalCategoryLabels, type AsayellRepository, type GoalCategory } from './repository'
import { routePath } from './routes'

const autoCheerMessages = [
  '応援しています。挑戦していること自体がすごいことです。',
  'あなたの夢が叶うことを楽しみにしています。',
  '無理せず自分のペースで頑張ってください!!',
  'あなたと一緒に僕も頑張りたいと思います！',
]

export function GoalRegistration({ repository }: { repository: AsayellRepository }) {
  const navigate = useNavigate()
  const [fields, setFields] = useState({ title: '', time: '' })
  const [category, setCategory] = useState<GoalCategory>(defaultGoalCategory)
  const [isPublic, setIsPublic] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const [accountName, setAccountName] = useState<string | null | undefined>(undefined)
  const [profileError, setProfileError] = useState(false)
  const valid = Boolean(accountName) && isValidRegistration(fields)

  useEffect(() => {
    let requestId = 0

    function loadProfile() {
      const id = ++requestId
      setAccountName(undefined)
      setProfileError(false)
      void repository.getProfile().then((profile) => {
        if (requestId === id) setAccountName(profile?.accountName ?? null)
      }).catch(() => {
        if (requestId === id) setProfileError(true)
      })
    }

    function restore(event: PageTransitionEvent) {
      if (event.persisted) loadProfile()
    }

    loadProfile()
    window.addEventListener('pageshow', restore)
    return () => {
      requestId += 1
      window.removeEventListener('pageshow', restore)
    }
  }, [repository])

  function update(field: keyof typeof fields, value: string) {
    setFields((current) => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid || submitting.current) return

    submitting.current = true
    setSaving(true)
    setError('')
    try {
      const goal = await repository.createGoal({
        title: fields.title.trim(),
        wake_at: nextWakeAt(fields.time),
        category,
        isPublic,
      })
      try {
        await repository.postMessage(goal.support_token, {
          sender: 'マル',
          body: autoCheerMessages[Math.floor(Math.random() * autoCheerMessages.length)],
        })
      } catch {
        // The goal is already saved. Do not retry a post that may have reached the server.
      }
      void navigate(routePath('share', goal.goal_id))
    } catch {
      submitting.current = false
      setSaving(false)
      setError('今は目標を登録できませんでした。入力した内容はそのままです。もう一度お試しください。')
    }
  }

  return (
    <>
      <p className="intro">明日の朝が少し楽しみになることを、ひとつ書いてみませんか。</p>
      <form className="goal-form" onSubmit={submit} aria-busy={saving}>
        {profileError && <p role="alert">アカウント名を読み込めませんでした。もう一度ページを開いてください。</p>}
        {!profileError && accountName === undefined && <p role="status">アカウント名を読み込んでいます。</p>}
        {accountName === null && <p><Link to={import.meta.env.BASE_URL + 'me'}>プロフィール</Link>でアカウント名を設定してください。</p>}
        {accountName && <p className="account-name">アカウント名 {accountName}</p>}
        <fieldset className="category-field" disabled={saving}>
          <legend>種類</legend>
          <div className="category-options">
            {(Object.keys(goalCategoryLabels) as GoalCategory[]).map((option) => (
              <label key={option}>
                <input type="radio" name="category" value={option} checked={category === option}
                  onChange={() => setCategory(option)} />
                <span>{goalCategoryLabels[option]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label>
            夢・目標・楽しみ <span className="hint">（{goalLimits.title}文字まで）</span>
            <input name="title" required maxLength={goalLimits.title}
              placeholder="例：先輩に質問できるようになる"
              aria-describedby="goal-title-examples"
              value={fields.title} onChange={(event) => update('title', event.target.value)} />
          </label>
          <ul className="hint goal-title-examples" id="goal-title-examples" aria-label="目標の入力例">
            <li>初めての商談、緊張するけど頑張る</li>
            <li>朝の満員電車に負けずに出社する</li>
            <li>先輩に質問できるようになる</li>
          </ul>
        </div>
        <label>
          起床予定時刻 <span className="hint">（日本時間）</span>
          <input name="wakeTime" type="time" required
            value={fields.time} onChange={(event) => update('time', event.target.value)} />
        </label>
        <label className="visibility-option">
          <input name="isPublic" type="checkbox" checked={isPublic} disabled={saving}
            aria-describedby="public-goal-description"
            onChange={(event) => setIsPublic(event.target.checked)} />
          みんなに公開する
        </label>
        <p className="visibility-description" id="public-goal-description">
          起床予定時刻まで、アカウント名・目標タイトル・起床予定が公開されます。
          エールの本文と本人専用リンクは公開されません。
        </p>
        {error && <p className="feedback" role="alert">{error}</p>}
        <button className="action" type="submit" disabled={!valid || saving}>
          {saving ? '登録中…' : '目標を登録する'}
        </button>
      </form>
    </>
  )
}
