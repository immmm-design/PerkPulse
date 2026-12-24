'use client'

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

interface Toast { id: number; text: string; undo?: () => void; tone?: 'error' }
const Ctx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const count = useRef(0)

  const show = useCallback((t: Omit<Toast, 'id'>) => {
    clearTimeout(timer.current)
    setToast({ ...t, id: ++count.current })
    timer.current = setTimeout(() => setToast(null), t.undo || t.tone === 'error' ? 7000 : 4000)
  }, [])

  return (
    <Ctx.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-50 flex justify-center md:bottom-8">
        {toast && (
          <div key={toast.id} className={`toast-in pointer-events-auto flex min-h-[48px] items-center gap-4 rounded-lg px-4 text-[15px] text-white shadow-lg ${toast.tone === 'error' ? 'bg-stamp-dark' : 'bg-ink'}`}>
            <span className="py-2">{toast.text}</span>
            {toast.undo && (
              <button type="button" className="min-h-[44px] font-semibold underline underline-offset-4" onClick={() => { toast.undo?.(); setToast(null) }}>Undo</button>
            )}
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}
