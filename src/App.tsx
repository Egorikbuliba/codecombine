import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Board } from './types'
import {
  cacheKeyFor,
  createBoard,
  duplicateBoard,
  loadBoards,
  loadBoardsFromDb,
  normalizeBoard,
  saveBoards,
  saveBoardsToDb,
  uid,
} from './lib/storage'
import { fetchCloudBoards, pushCloudBoards } from './lib/cloud'
import { cloudEnabled, supabase } from './lib/supabase'
import { AuthScreen } from './components/AuthScreen'
import { ConfirmDialog, NameDialog } from './components/Dialogs'
import { BoardLibrary } from './components/BoardLibrary'
import { BoardView } from './components/BoardView'
import { ExportDialog } from './components/ExportDialog'
import { MenuIcon } from './components/Icons'
import { PixelBackground } from './components/PixelBackground'
import { PixelLogo } from './components/PixelLogo'
import { Preloader } from './components/Preloader'
import { Sidebar } from './components/Sidebar'
import type { SyncState } from './components/Sidebar'

export default function App() {
  const [boards, setBoards] = useState<Board[]>(() => loadBoards())
  const [activeId, setActiveId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<Board | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Board | null>(null)
  const [exportTarget, setExportTarget] = useState<Board | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(!cloudEnabled)
  const [guestMode, setGuestMode] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [syncState, setSyncState] = useState<SyncState>('loading')
  const [storageBroken, setStorageBroken] = useState(false)

  const syncedRef = useRef<Map<string, string>>(new Map())
  const readyRef = useRef(false)
  const userId = session?.user.id ?? null

  useEffect(() => {
    if (!supabase) return
    let alive = true

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      setSession(data.session ?? null)
      setAuthReady(true)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next ?? null)
      setAuthReady(true)
    })

    return () => {
      alive = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase) return

    if (!userId) {
      readyRef.current = false
      syncedRef.current = new Map()
      setBoards(loadBoards())
      setSyncState('saved')
      return
    }

    let alive = true
    readyRef.current = false
    setSyncState('loading')
    setBoards(loadBoards(cacheKeyFor(userId)))

    loadBoardsFromDb(cacheKeyFor(userId)).then((cached) => {
      if (!alive || readyRef.current || cached.length === 0) return
      setBoards(cached)
    })

    fetchCloudBoards(userId)
      .then((remote) => {
        if (!alive) return
        syncedRef.current = new Map(remote.map((board) => [board.id, JSON.stringify(board)]))
        setBoards(remote)
        readyRef.current = true
        setSyncState('saved')
      })
      .catch((error) => {
        if (!alive) return
        console.error('Не удалось загрузить дашборды', error)
        readyRef.current = true
        setSyncState('error')
      })

    return () => {
      alive = false
    }
  }, [userId])

  // Гостевые доски: IndexedDB держит больше данных, чем localStorage,
  // и спасает, когда в браузере не хватает квоты (частая причина потерь в Firefox).
  useEffect(() => {
    if (userId) return
    if (cloudEnabled && !guestMode) return
    let alive = true
    loadBoardsFromDb().then((stored) => {
      if (!alive || stored.length === 0) return
      setBoards((current) => {
        const currentTime = current.reduce((max, board) => Math.max(max, board.updatedAt || 0), 0)
        const storedTime = stored.reduce((max, board) => Math.max(max, board.updatedAt || 0), 0)
        return storedTime > currentTime ? stored : current
      })
    })
    return () => {
      alive = false
    }
  }, [userId, guestMode])

  useEffect(() => {
    if (!userId) {
      if (cloudEnabled && !guestMode) return
      const localOk = saveBoards(boards)
      let alive = true
      saveBoardsToDb(boards).then((dbOk) => {
        if (alive) setStorageBroken(!localOk && !dbOk)
      })
      return () => {
        alive = false
      }
    }
    if (!readyRef.current) return

    const key = cacheKeyFor(userId)
    saveBoards(boards, key)
    let cacheAlive = true
    saveBoardsToDb(boards, key).then((dbOk) => {
      if (cacheAlive && dbOk) setStorageBroken(false)
    })
    setSyncState('saving')

    const timer = window.setTimeout(() => {
      const changed: Board[] = []
      for (const board of boards) {
        if (syncedRef.current.get(board.id) !== JSON.stringify(board)) changed.push(board)
      }
      const alive = new Set(boards.map((board) => board.id))
      const removed = [...syncedRef.current.keys()].filter((id) => !alive.has(id))

      if (changed.length === 0 && removed.length === 0) {
        setSyncState('saved')
        return
      }

      pushCloudBoards(userId, changed, removed)
        .then(() => {
          for (const board of changed) syncedRef.current.set(board.id, JSON.stringify(board))
          for (const id of removed) syncedRef.current.delete(id)
          setSyncState('saved')
        })
        .catch((error) => {
          console.error('Не удалось сохранить дашборды', error)
          setSyncState('error')
        })
    }, 700)

    return () => {
      cacheAlive = false
      window.clearTimeout(timer)
    }
  }, [boards, userId, guestMode])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2400)
    return () => window.clearTimeout(timer)
  }, [toast])

  const activeBoard = boards.find((board) => board.id === activeId) ?? null

  const updateBoard = useCallback((next: Board) => {
    setBoards((previous) => previous.map((board) => (board.id === next.id ? next : board)))
  }, [])

  const handleCreate = (name: string) => {
    const board = createBoard(name)
    setBoards((previous) => [board, ...previous])
    setActiveId(board.id)
    setSidebarOpen(false)
    setToast('Дашборд создан')
  }

  const handleDuplicate = (id: string) => {
    const source = boards.find((board) => board.id === id)
    if (!source) return
    const copy = duplicateBoard(source)
    setBoards((previous) => [copy, ...previous])
    setToast('Копия добавлена')
  }

  const handleRename = (bid: string, name: string) => {
    setBoards((previous) =>
      previous.map((board) =>
        board.id === bid ? { ...board, name, updatedAt: Date.now() } : board,
      ),
    )
    setToast('Название изменено')
  }

  const handleDelete = (id: string) => {
    setBoards((previous) => previous.filter((board) => board.id !== id))
    if (activeId === id) setActiveId(null)
    setToast('Дашборд удалён')
  }

  const handleImport = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const candidates = Array.isArray(parsed) ? parsed : [parsed]
      const imported = candidates
        .map((item) => normalizeBoard(item))
        .filter((board): board is Board => Boolean(board))
        .map((board) => ({ ...board, id: uid(), updatedAt: Date.now() }))
      if (imported.length === 0) {
        setToast('В файле нет дашборда')
        return
      }
      setBoards((previous) => [...imported, ...previous])
      setActiveId(imported[0].id)
      setSidebarOpen(false)
      setToast(imported.length === 1 ? 'Дашборд импортирован' : `Импортировано: ${imported.length}`)
    } catch {
      setToast('Не удалось прочитать JSON')
    }
  }

  const handleSignOut = () => {
    setActiveId(null)
    setGuestMode(false)
    setAuthMode('login')
    setToast('Вы вышли из аккаунта')
    void supabase?.auth.signOut()
  }

  const handleAddAccount = () => {
    setActiveId(null)
    setGuestMode(false)
    setAuthMode('signup')
    void supabase?.auth.signOut()
  }

  if (cloudEnabled && !authReady) {
    return (
      <div className="app-shell">
        <Preloader onDone={() => undefined} />
      </div>
    )
  }

  if (cloudEnabled && !session && !guestMode) {
    return (
      <div className="app-shell auth-shell">
        <PixelBackground />
        <AuthScreen initialMode={authMode} onGuest={() => setGuestMode(true)} />
      </div>
    )
  }

  return (
    <div className="app-shell">
      {loading ? <Preloader onDone={() => setLoading(false)} /> : null}

      <Sidebar
        boards={boards}
        activeId={activeId}
        libraryActive={!activeBoard}
        open={sidebarOpen}
        account={
          session
            ? {
                email: session.user.email ?? 'аккаунт',
                status: syncState,
              }
            : null
        }
        onClose={() => setSidebarOpen(false)}
        onOpenBoard={(id) => {
          setActiveId(id)
          setSidebarOpen(false)
        }}
        onOpenLibrary={() => setActiveId(null)}
        onCreate={() => setCreateOpen(true)}
        onImport={handleImport}
        onSignOut={handleSignOut}
        onAddAccount={handleAddAccount}
        canSignIn={cloudEnabled && !session}
        onSignIn={() => {
          setAuthMode('login')
          setGuestMode(false)
        }}
      />

      <main className="main-area">
        {!activeBoard ? <PixelBackground /> : null}
        {!activeBoard ? (
        <div className="mobile-topbar">
          <button
            type="button"
            className="icon-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Открыть меню"
          >
            <MenuIcon size={18} />
          </button>
          <span>CODECOMBINE</span>
          <PixelLogo size={16} className="mobile-logo" />
        </div>
        ) : null}

        {activeBoard ? (
          <BoardView
            key={activeBoard.id}
            board={activeBoard}
            onChange={updateBoard}
            onBack={() => setActiveId(null)}
            onToggleSidebar={() => setSidebarOpen(true)}
          />
        ) : (
          <BoardLibrary
            boards={boards}
            onOpen={(id) => setActiveId(id)}
            onCreate={() => setCreateOpen(true)}
            onRename={(id) => {
              const target = boards.find((board) => board.id === id) ?? null
              setRenameTarget(target)
            }}
            onDuplicate={handleDuplicate}
            onExport={(id) => {
              const target = boards.find((board) => board.id === id) ?? null
              setExportTarget(target)
            }}
            onDelete={(id) => {
              const target = boards.find((board) => board.id === id) ?? null
              setDeleteTarget(target)
            }}
          />
        )}
      </main>

      {createOpen ? (
        <NameDialog
          title="Новый дашборд"
          label="Название"
          initialValue="Новый дашборд"
          confirmLabel="Создать"
          onConfirm={handleCreate}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}

      {renameTarget ? (
        <NameDialog
          title="Переименовать дашборд"
          label="Название"
          initialValue={renameTarget.name}
          confirmLabel="Сохранить"
          onConfirm={(name) => handleRename(renameTarget.id, name)}
          onClose={() => setRenameTarget(null)}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Удалить дашборд?"
          text={`«${deleteTarget.name}» исчезнет из списка дашбордов.`}
          confirmLabel="Удалить"
          onConfirm={() => handleDelete(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}

      {exportTarget ? (
        <ExportDialog
          board={exportTarget}
          nodes={exportTarget.nodes}
          edges={exportTarget.edges}
          onClose={() => setExportTarget(null)}
        />
      ) : null}

      {storageBroken ? (
        <div className="storage-warning" role="status">
          <span>Браузер не сохраняет доски. Проверь настройки хранения данных.</span>
          {cloudEnabled && !session ? (
            <button type="button" onClick={() => setGuestMode(false)}>
              Войти в аккаунт
            </button>
          ) : null}
        </div>
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  )
}
