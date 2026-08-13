'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { WhatsAppIcon } from './whatsapp-icon'

type Props = {
  href: string
  brandName?: string
}

export function WhatsAppWidget({ href, brandName = 'PR Platform Support' }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="fixed bottom-6 right-6 z-40">
      {open && (
        <div
          role="dialog"
          aria-label="Chat with us on WhatsApp"
          className="absolute bottom-[calc(100%+16px)] right-0 w-80 max-w-[calc(100vw-3rem)] rounded-2xl border border-border bg-surface-raised shadow-xl overflow-hidden dialog-enter"
        >
          <div className="bg-green px-5 py-5">
            <div className="flex items-center justify-center w-11 h-11 rounded-full bg-white/15 mb-3">
              <WhatsAppIcon className="w-6 h-6 text-white" />
            </div>
            <p
              className="text-lg font-semibold leading-snug text-white text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Chat with us on WhatsApp
            </p>
            <p className="text-sm text-white/85 mt-1.5 leading-relaxed">
              Get an instant answer from our team — no forms, no waiting.
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs text-foreground-muted mb-3">We typically reply within a few minutes.</p>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 p-3 rounded-xl border border-border bg-surface-muted/50 hover:bg-surface-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span className="flex items-center justify-center w-11 h-11 rounded-full bg-green text-white shrink-0">
                <WhatsAppIcon className="w-5 h-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink truncate">{brandName}</span>
                <span className="block text-xs text-foreground-muted truncate">Tap to start a chat</span>
              </span>
              <WhatsAppIcon className="w-5 h-5 text-green shrink-0" />
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? 'Close WhatsApp chat' : 'Chat with us on WhatsApp'}
        className="flex items-center justify-center w-14 h-14 rounded-full bg-green text-white shadow-xl hover:bg-green/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {open ? <X className="w-6 h-6" /> : <WhatsAppIcon className="w-7 h-7" />}
      </button>
    </div>
  )
}
