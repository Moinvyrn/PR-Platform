'use client'

import { useActionState, useEffect, useRef } from 'react'
import { Lock, Send } from 'lucide-react'
import { sendOrderMessage } from '@/lib/actions/messages'
import { idleActionState } from '@/lib/types/action-state'
import { formatRelativeTime } from '@/lib/utils'

type Message = {
  id: string
  body: string
  isInternalNote: boolean
  createdAt: Date
  senderId: string
  senderName: string | null
  senderRole: string | null
}

type Props = {
  orderId: string
  messages: Message[]
  currentActorId: string
  isStaff: boolean
}

export function MessageThread({ orderId, messages, currentActorId, isStaff }: Props) {
  const [state, action, pending] = useActionState(sendOrderMessage, idleActionState)
  const formRef = useRef<HTMLFormElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  // Clear the box and scroll to the newest message after a successful send.
  useEffect(() => {
    if (state.status !== 'success') return
    formRef.current?.reset()
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [state.status])

  return (
    <div className="flex flex-col">
      {messages.length === 0 ? (
        <p className="text-sm text-foreground-muted py-6 text-center">
          No messages yet. Ask us anything about this order.
        </p>
      ) : (
        <ul className="space-y-4 max-h-96 overflow-y-auto overscroll-contain pr-1 mb-4">
          {messages.map((message) => {
            const mine = message.senderId === currentActorId
            return (
              <li
                key={message.id}
                className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    message.isInternalNote
                      ? 'bg-green/10 border border-green/30 text-ink'
                      : mine
                        ? 'bg-ink text-paper'
                        : 'bg-surface-muted text-foreground'
                  }`}
                >
                  {message.isInternalNote && (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-green mb-1">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Internal note — not visible to the customer
                    </span>
                  )}
                  {message.body}
                </div>
                <span className="mt-1 text-xs text-foreground-muted">
                  {mine ? 'You' : (message.senderName ?? 'Team')} ·{' '}
                  {formatRelativeTime(message.createdAt)}
                </span>
              </li>
            )
          })}
          <div ref={endRef} />
        </ul>
      )}

      <form ref={formRef} action={action} className="space-y-2">
        <input type="hidden" name="orderId" value={orderId} />

        <label htmlFor="message-body" className="sr-only">
          Message
        </label>
        <textarea
          id="message-body"
          name="body"
          rows={3}
          required
          maxLength={5000}
          placeholder="Write a message…"
          aria-invalid={state.fieldErrors?.body ? true : undefined}
          aria-describedby={state.fieldErrors?.body ? 'message-error' : undefined}
          className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted resize-y focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
            state.fieldErrors?.body ? 'border-coral' : 'border-border'
          }`}
        />

        {state.status === 'error' && (
          <p id="message-error" role="alert" className="text-sm text-coral">
            {state.fieldErrors?.body?.[0] ?? state.formError}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap">
          {isStaff ? (
            <label className="flex items-center gap-2 text-sm text-foreground-muted cursor-pointer">
              <input
                type="checkbox"
                name="isInternalNote"
                className="w-4 h-4 rounded border-border accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              />
              Internal note (staff only)
            </label>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            {pending ? 'Sending…' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  )
}
