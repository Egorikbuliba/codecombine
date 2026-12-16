import { useEffect, useRef, useState } from 'react'
import type { Board } from '../types'
import { blockCountLabel, formatDate } from '../lib/format'
import { ChevronUpIcon, GridIcon, LogOutIcon, PlusIcon, SearchIcon, UploadIcon, XIcon } from './Icons'
import { PixelLogo } from './PixelLogo'

export type SyncState = 'loading' | 'saving' | 'saved' | 'error'

interface SidebarProps {
  boards: Board[]
  activeId: string | null
  libraryActive: boolean
  open: boolean
  account: { email: string; status: SyncState } | null
  canSignIn: boolean
  onClose: () => void
  onOpenBoard: (id: string) => void
  onOpenLibrary: () => void
  onCreate: () => void
  onImport: (file: File) => void
  onSignOut: () => void
  onSignIn: () => void
  onAddAccount: () => void
}

export function Sidebar({
  boards,
  activeId,
  libraryActive,
  open,
  account,
  canSignIn,
  onClose,
  onOpenBoard,
  onOpenLibrary,
  onCreate,
  onImport,
  onSignOut,
  onSignIn,
  onAddAccount,
}: SidebarProps) {
  const [query, setQuery] = useState('')
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const accountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!accountMenuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [accountMenuOpen])
  const visible = boards
    .filter((board) => board.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <>
      <button
        type="button"
        className={`sidebar-scrim ${open ? 'is-visible' : ''}`}
        aria-label="Закрыть меню"
        onClick={onClose}
      />
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-lockup">
            <PixelLogo size={34} className="brand-pixel" />
            <span className="brand-word">
              CODE
              <br />
              COMBINE
            </span>
          </div>
          <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="Закрыть меню">
            <XIcon size={17} />
          </button>
        </div>

        <div className="sidebar-actions">
          {boards.length > 0 ? (
            <button type="button" className="button button-light button-block" onClick={onCreate}>
              <PlusIcon size={16} />
              Новый дашборд
            </button>
          ) : null}
        </div>

        <label className="search-field">
          <SearchIcon size={15} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск"
            aria-label="Поиск по дашбордам"
          />
        </label>

        <div className="sidebar-section-head">
          <button
            type="button"
            className={`sidebar-section-title ${libraryActive ? 'is-active' : ''}`}
            onClick={() => {
              onOpenLibrary()
              onClose()
            }}
          >
            <GridIcon size={14} />
            Мои дашборды
          </button>
          <span className="count">{boards.length}</span>
        </div>

        <div className="board-links">
          {visible.length === 0 ? (
            <p className="sidebar-empty">{query ? 'Ничего не найдено' : 'Пока ни одного дашборда'}</p>
          ) : (
            visible.map((board) => (
              <button
                key={board.id}
                type="button"
                className={`board-link ${activeId === board.id ? 'is-active' : ''}`}
                onClick={() => {
                  onOpenBoard(board.id)
                  onClose()
                }}
              >
                <span className="board-link-name">{board.name}</span>
                <span className="board-link-meta">
                  {blockCountLabel(board.nodes.filter((node) => node.type !== 'group').length)}
                  <span className="dot-sep">·</span>
                  {formatDate(board.updatedAt)}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="sidebar-bottom">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onImport(file)
              event.target.value = ''
            }}
          />
          <button type="button" className="button button-ghost button-block" onClick={() => fileRef.current?.click()}>
            <UploadIcon size={15} />
            Импорт JSON
          </button>

          {account ? (
            <div className="account-block" ref={accountRef}>
              <button
                type="button"
                className={`account-trigger ${accountMenuOpen ? 'is-open' : ''}`}
                onClick={() => setAccountMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                title={account.email}
              >
                <span className="account-avatar" aria-hidden="true">
                  {account.email.trim().charAt(0).toUpperCase() || '?'}
                </span>
                <span className="account-email">{account.email}</span>
                <ChevronUpIcon size={14} className="account-chevron" />
              </button>
              {account.status === 'error' ? (
                <p className="account-note">Нет связи с сервером</p>
              ) : null}
              {accountMenuOpen ? (
                <div className="account-menu" role="menu" aria-label="Аккаунт">
                  <button
                    type="button"
                    role="menuitem"
                    className="account-menu-item"
                    onClick={() => {
                      setAccountMenuOpen(false)
                      onAddAccount()
                      onClose()
                    }}
                  >
                    <PlusIcon size={14} />
                    Добавить новый аккаунт
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="account-menu-item"
                    onClick={() => {
                      setAccountMenuOpen(false)
                      onSignOut()
                      onClose()
                    }}
                  >
                    <LogOutIcon size={14} />
                    Выйти из аккаунта
                  </button>
                </div>
              ) : null}
            </div>
          ) : canSignIn ? (
            <button
              type="button"
              className="button button-ghost button-block"
              onClick={() => {
                onSignIn()
                onClose()
              }}
            >
              Войти в аккаунт
            </button>
          ) : null}
        </div>
      </aside>
    </>
  )
}
