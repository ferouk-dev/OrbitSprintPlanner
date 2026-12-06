import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUp,
  Check,
  KeyRound,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button, IconButton } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/display'
import { useToast } from '@/context/toast'
import {
  useAgentStatusQuery,
  useAgentThreadQuery,
  useAgentThreadsQuery,
  useCreateAgentThread,
  useDeleteAgentThread,
  useSendAgentMessage,
} from '@/hooks/queries'
import { cn } from '@/lib/utils'
import { PageHeader } from '../components/page-header'

const SUGGESTIONS = [
  'What should I focus on today?',
  'Create three tasks to finish the landing page',
  'What is overdue right now?',
  'How many focus minutes did I log this week?',
]

const PROVIDERS = { gemini: 'Gemini', openai: 'OpenAI-compatible', zai: 'Z.ai' }

function SetupCard() {
  return (
    <div className="glass rounded-3xl p-6">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-line/[0.20] bg-accent/[0.15] text-accent2">
        <KeyRound size={18} aria-hidden />
      </span>
      <h2 className="mt-4 font-display text-lg font-semibold tracking-tight text-ink">
        Assistant integration is not configured
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        The workspace, sprint board and task management are fully available. The chat keeps its
        conversation history, but it will not invent answers or modify your tasks until an AI
        provider adapter is added to the Java backend.
      </p>
    </div>
  )
}

function Bubble({ message }) {
  const mine = message.role === 'user'
  return (
    <div className={cn('flex gap-2.5', mine ? 'justify-end' : 'justify-start')}>
      {mine ? null : (
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line/[0.22] bg-[linear-gradient(140deg,rgb(var(--accent)/0.45),rgb(var(--accent-3)/0.25))] text-white">
          <Sparkles size={14} aria-hidden />
        </span>
      )}
      <div className={cn('max-w-[85%] sm:max-w-[75%]', mine && 'items-end')}>
        <div
          className={cn(
            'rounded-2xl border px-4 py-3 text-sm leading-relaxed',
            mine
              ? 'border-accent/[0.30] bg-accent/[0.18] text-ink'
              : 'border-line/[0.14] bg-line/[0.05] text-ink',
          )}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        {message.actions?.length ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {message.actions.map((action) => (
              <li
                key={action}
                className="inline-flex items-center gap-1.5 rounded-full border border-success/[0.25] bg-success/[0.10] px-2.5 py-1 text-[11px] text-success"
              >
                <Check size={11} aria-hidden />
                {action}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}

export default function AgentPage() {
  const toast = useToast()

  const status = useAgentStatusQuery()
  const threads = useAgentThreadsQuery()
  const createThread = useCreateAgentThread()
  const deleteThread = useDeleteAgentThread()
  const send = useSendAgentMessage()

  const [activeId, setActiveId] = useState(null)
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(null)

  const thread = useAgentThreadQuery(activeId)
  const messages = thread.data?.messages ?? []
  const configured = status.data?.configured !== false

  const bottomRef = useRef(null)
  const autoPicked = useRef(false)

  useEffect(() => {
    if (autoPicked.current || activeId) return
    const first = threads.data?.threads?.[0]
    if (!first) return
    autoPicked.current = true
    setActiveId(first.id)
  }, [threads.data, activeId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length, pending])

  const submit = async (value) => {
    const content = (value ?? draft).trim()
    if (!content || pending) return
    if (!configured) {
      toast.error('The agent is not connected', 'This Java build does not include an AI provider adapter.')
      return
    }
    setDraft('')
    setPending(content)
    try {
      const data = await send.mutateAsync({ threadId: activeId, content })
      setActiveId(data.thread.id)
      autoPicked.current = true
    } catch (error) {
      setDraft(content)
      toast.error('The agent could not answer', error.message)
    } finally {
      setPending(null)
    }
  }

  const startFresh = async () => {
    try {
      const data = await createThread.mutateAsync()
      setActiveId(data.thread.id)
      autoPicked.current = true
    } catch (error) {
      toast.error('Could not start a conversation', error.message)
    }
  }

  const removeThread = async (threadId) => {
    try {
      await deleteThread.mutateAsync(threadId)
      if (activeId === threadId) setActiveId(null)
    } catch (error) {
      toast.error('Could not delete that conversation', error.message)
    }
  }

  const list = threads.data?.threads ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Agent"
        title="An agent that works in your orbit."
        description="Ask in French or English. Gemini can use your current tasks and projects to help you plan your work."
        actions={
          <Button variant="gradient" onClick={startFresh} disabled={createThread.isPending}>
            <MessageSquarePlus size={15} aria-hidden />
            New conversation
          </Button>
        }
      />

      {status.isLoading ? (
        <Skeleton className="h-40" />
      ) : configured ? null : (
        <SetupCard />
      )}

      <div className="grid gap-4 lg:grid-cols-[15rem_1fr]">
        <section aria-label="Conversations" className="min-w-0">
          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {threads.isLoading ? (
              <>
                <Skeleton className="h-10 w-40 shrink-0 lg:w-full" />
                <Skeleton className="h-10 w-40 shrink-0 lg:w-full" />
              </>
            ) : list.length ? (
              list.map((entry) => (
                <div key={entry.id} className="group relative shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => setActiveId(entry.id)}
                    aria-current={entry.id === activeId ? 'true' : undefined}
                    className={cn(
                      'w-full rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                      entry.id === activeId
                        ? 'border-line/[0.30] bg-[linear-gradient(120deg,rgb(var(--accent)/0.24),rgb(var(--accent-3)/0.10))] text-ink'
                        : 'border-line/[0.10] text-muted hover:border-line/[0.25] hover:text-ink',
                    )}
                  >
                    <span className="block max-w-[13rem] truncate pr-6 text-sm">{entry.title}</span>
                    {entry.preview ? (
                      <span className="mt-0.5 block max-w-[13rem] truncate text-[11px] text-faint">
                        {entry.preview}
                      </span>
                    ) : null}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeThread(entry.id)}
                    aria-label={`Delete conversation ${entry.title}`}
                    className="absolute right-1.5 top-1.5 rounded-full p-1.5 text-faint opacity-0 transition hover:bg-line/[0.15] hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 size={12} aria-hidden />
                  </button>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-line/[0.16] px-3 py-3 text-xs text-faint lg:py-4">
                No conversations yet. Ask the first question below.
              </p>
            )}
          </div>
        </section>

        <section
          aria-label="Conversation"
          className="glass flex min-h-[32rem] flex-col overflow-hidden rounded-3xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line/[0.10] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line/[0.22] bg-accent/[0.16] text-accent2">
                <Sparkles size={14} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  {thread.data?.thread?.title ?? 'Orbit agent'}
                </p>
                <p className="text-[11px] text-faint">
                  {configured
                    ? `${PROVIDERS[status.data?.provider] ?? 'Model'} · ${status.data?.model}`
                    : 'Not connected'}
                </p>
              </div>
            </div>
            {send.isPending ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-accent2">
                <Loader2 size={12} className="animate-spin" aria-hidden />
                thinking
              </span>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
            {thread.isLoading ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-16 w-2/3" />
                <Skeleton className="h-16 w-1/2 self-end" />
              </div>
            ) : messages.length || pending ? (
              <div className="flex flex-col gap-4">
                <AnimatePresence initial={false}>
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Bubble message={message} />
                    </motion.div>
                  ))}
                </AnimatePresence>

                {pending ? (
                  <>
                    <Bubble message={{ role: 'user', content: pending, actions: [] }} />
                    <div className="flex items-center gap-2.5 text-xs text-muted">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line/[0.22] bg-line/[0.08] text-accent2">
                        <Loader2 size={13} className="animate-spin" aria-hidden />
                      </span>
                      Reading your workspace…
                    </div>
                  </>
                ) : null}
                <div ref={bottomRef} />
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="Ask about your real work"
                description="Orbit can review your tasks and projects and help you decide what to do next. Try one of these:"
                action={
                  <div className="flex max-w-lg flex-wrap justify-center gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => submit(suggestion)}
                        disabled={createThread.isPending}
                        className="rounded-full border border-line/[0.18] bg-line/[0.05] px-3 py-1.5 text-xs text-muted transition hover:border-line/[0.35] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                }
              />
            )}
          </div>

          <form
            className="border-t border-line/[0.10] p-3"
            onSubmit={(event) => {
              event.preventDefault()
              submit()
            }}
          >
            <div className="flex items-end gap-2 rounded-2xl border border-line/[0.18] bg-line/[0.06] p-2 focus-within:border-accent2/[0.45]">
              <label htmlFor="agent-prompt" className="sr-only">
                Message the agent
              </label>
              <textarea
                id="agent-prompt"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    submit()
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder={
                  configured
                    ? 'Ask for a plan, a task, or what to do next…'
                    : 'Connect an API key to start talking'
                }
                className="max-h-40 min-h-[2.5rem] w-full resize-none bg-transparent px-2 py-2 text-sm leading-relaxed text-ink placeholder:text-faint focus:outline-none"
              />
              <IconButton
                label="Send message"
                type="submit"
                disabled={!draft.trim() || Boolean(pending)}
                className="h-9 w-9 shrink-0 bg-accent/[0.25] text-ink disabled:opacity-40"
              >
                {pending ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden />
                ) : (
                  <ArrowUp size={15} aria-hidden />
                )}
              </IconButton>
            </div>
            <p className="mt-2 px-1 text-[11px] text-faint">
              Enter sends · Shift+Enter adds a line · Orbit can advise from your workspace, but does not change tasks yet.
            </p>
          </form>
        </section>
      </div>
    </div>
  )
}
