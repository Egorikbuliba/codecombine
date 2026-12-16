import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { PixelLogo } from './PixelLogo'

type Mode = 'login' | 'signup'

function humanError(message: string): string {
  const text = message.toLowerCase()
  if (text.includes('invalid login credentials')) return 'Неверная почта или пароль'
  if (text.includes('already registered')) return 'Такая почта уже зарегистрирована'
  if (text.includes('email not confirmed')) return 'Сначала подтверди почту по ссылке из письма'
  if (text.includes('password should be at least')) return 'Пароль должен быть не короче 6 символов'
  if (text.includes('unable to validate email')) return 'Проверь адрес почты'
  if (text.includes('rate limit') || text.includes('too many')) return 'Слишком много попыток, подожди минуту'
  if (text.includes('failed to fetch') || text.includes('network')) return 'Нет связи с сервером'
  return message
}

export function AuthScreen({ onGuest }: { onGuest: () => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const hash = window.location.hash
    if (!hash.includes('error')) return
    const params = new URLSearchParams(hash.replace(/^#/, ''))
    const code = params.get('error_code')
    const description = (params.get('error_description') ?? '').toLowerCase()
    if (code === 'otp_expired' || description.includes('expired')) {
      setError('Ссылка подтверждения устарела или уже использована. Войди по паролю или зарегистрируйся заново.')
    } else if (code) {
      setError('Не удалось подтвердить почту. Попробуй войти по паролю.')
    } else {
      return
    }
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }, [])

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setNotice(null)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase || busy) return
    const cleanEmail = email.trim()
    if (!cleanEmail || !password) {
      setError('Заполни почту и пароль')
      return
    }
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      if (mode === 'login') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })
        if (authError) setError(humanError(authError.message))
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
          },
        })
        if (authError) {
          setError(humanError(authError.message))
        } else if (!data.session) {
          setNotice('Аккаунт создан. Подтверди почту по ссылке из письма, затем войди здесь.')
          setMode('login')
        }
      }
    } catch {
      setError('Нет связи с сервером')
    } finally {
      setBusy(false)
    }
  }

  const submitLabel = busy
    ? mode === 'login'
      ? 'Вхожу...'
      : 'Создаю...'
    : mode === 'login'
      ? 'Войти'
      : 'Создать аккаунт'

  return (
    <div className="auth-screen">
      <div className="auth-panel">
        <div className="auth-brand">
          <PixelLogo size={28} />
          <span className="brand-word">
            CODE
            <br />
            COMBINE
          </span>
        </div>
        <p className="auth-lead">
          Схемы не привязаны к браузеру. Войди, и дашборды откроются на любом устройстве.
        </p>

        <div className="auth-tabs" role="tablist" aria-label="Вход или регистрация">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'is-active' : ''}
            onClick={() => switchMode('login')}
          >
            Вход
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? 'is-active' : ''}
            onClick={() => switchMode('signup')}
          >
            Регистрация
          </button>
        </div>

        <form className="auth-form" onSubmit={submit}>
          <label className="auth-field">
            <span>Почта</span>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </label>

          <label className="auth-field">
            <span>Пароль</span>
            <input
              type="password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="Минимум 6 символов"
              minLength={6}
              required
            />
          </label>

          {error ? <p className="auth-message is-error">{error}</p> : null}
          {notice ? <p className="auth-message is-notice">{notice}</p> : null}

          <button type="submit" className="button button-light button-block" disabled={busy}>
            {submitLabel}
          </button>
        </form>

        <p className="auth-foot">
          {mode === 'login'
            ? 'Нет аккаунта? Перейди на вкладку регистрации.'
            : 'Пароль не короче 6 символов. Почту попросим подтвердить.'}
        </p>

        <button type="button" className="auth-guest" onClick={onGuest}>
          Открыть локальные дашборды без входа
        </button>
      </div>
    </div>
  )
}
