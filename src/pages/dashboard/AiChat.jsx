import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Trash2, AlertTriangle, Plus, MessageSquare, Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardLayout from '../../components/dashboard/DashboardLayout.jsx'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth.jsx'
import { useTable } from '../../hooks/useTable.js'

const GREETING = { role: 'penny', text: "Hi, I'm Penny. Ask me anything about your spending." }

// Requires the 0002_chat_conversations.sql migration — a chat_conversations
// table plus a conversation_id column on chat_messages. Without it, this
// page still works but every message falls back into one thread (same as
// before), because loadConversations() below will just come back empty.
export default function AiChat() {
  const { user } = useAuth()
  const { rows: expenses } = useTable('expenses')
  const { rows: income } = useTable('income')

  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([GREETING])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [syncWarning, setSyncWarning] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const endRef = useRef(null)

  useEffect(() => { if (user) loadConversations() }, [user])
  useEffect(() => { if (activeId) loadMessages(activeId) }, [activeId])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.length, loading])

  async function loadConversations() {
    try {
      const { data, error } = await supabase
        .from('chat_conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      setConversations(data || [])
      if (data?.length) setActiveId(data[0].id)
      else await handleNewChat()
    } catch {
      // Table probably doesn't exist yet — stay on a single in-memory chat
      // rather than breaking the page.
      setSyncWarning(true)
    }
  }

  async function loadMessages(conversationId) {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
      if (error) throw error
      setMessages(data?.length ? data.map((m) => ({ role: m.role, text: m.content })) : [GREETING])
    } catch {
      setMessages([GREETING])
    }
  }

  async function handleNewChat() {
    try {
      const { data, error } = await supabase
        .from('chat_conversations')
        .insert([{ user_id: user.id, title: 'New chat' }])
        .select()
      if (error) throw error
      setConversations((c) => [data[0], ...c])
      setActiveId(data[0].id)
      setMessages([GREETING])
    } catch {
      setSyncWarning(true)
      setMessages([GREETING])
    }
    setSidebarOpen(false)
  }

  async function handleDeleteConversation(id, e) {
    e.stopPropagation()
    try {
      await supabase.from('chat_conversations').delete().eq('id', id)
    } catch { /* local state still updates below either way */ }
    setConversations((c) => c.filter((conv) => conv.id !== id))
    if (activeId === id) {
      const remaining = conversations.filter((conv) => conv.id !== id)
      if (remaining.length) setActiveId(remaining[0].id)
      else handleNewChat()
    }
  }

  // Always update what's on screen FIRST, then persist in the background —
  // your message never depends on the database write to be visible.
  async function send(e) {
    e.preventDefault()
    const question = input.trim()
    if (!question || !activeId) return

    const isFirstMessage = messages.length <= 1
    setMessages((m) => [...m, { role: 'user', text: question }])
    setInput('')
    setLoading(true)

    supabase.from('chat_messages').insert([{ user_id: user.id, conversation_id: activeId, role: 'user', content: question }]).then(({ error }) => { if (error) setSyncWarning(true) })

    // First message in a chat becomes its title, like every other chat app.
    if (isFirstMessage) {
      const title = question.slice(0, 48)
      supabase.from('chat_conversations').update({ title }).eq('id', activeId).then(() => {
        setConversations((c) => c.map((conv) => (conv.id === activeId ? { ...conv, title } : conv)))
      })
    }

    try {
      const recentHistory = [...messages, { role: 'user', text: question }]
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.text }))

      const { data, error } = await supabase.functions.invoke('ai-insights', {
        body: { question, expenses, income, history: recentHistory },
      })
      if (error) throw error
      const answer = data?.answer || "I couldn't work that out — try rephrasing."
      setMessages((m) => [...m, { role: 'penny', text: answer }])
      supabase.from('chat_messages').insert([{ user_id: user.id, conversation_id: activeId, role: 'penny', content: answer }]).then(({ error }) => { if (error) setSyncWarning(true) })
    } catch {
      const fallback = 'Ask Penny is offline right now — check the ai-insights Edge Function is deployed with a GEMINI_API_KEY set.'
      setMessages((m) => [...m, { role: 'penny', text: fallback }])
    } finally {
      setLoading(false)
    }
  }

  const sidebar = (
    <div className="glass-strong p-3 h-full flex flex-col w-full sm:w-64 shrink-0">
      <button onClick={handleNewChat} className="flex items-center gap-2 text-sm font-semibold px-3 py-2.5 rounded-[12px] text-white mb-3" style={{ background: 'var(--pw-emerald-600)' }}>
        <Plus size={15} /> New chat
      </button>
      <div className="flex-1 overflow-y-auto space-y-1">
        {conversations.map((c) => (
          <button
            key={c.id}
            onClick={() => { setActiveId(c.id); setSidebarOpen(false) }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-[10px] text-xs text-left group"
            style={c.id === activeId ? { background: 'var(--pw-emerald-600)', color: 'white' } : {}}
          >
            <MessageSquare size={13} className="shrink-0 opacity-70" />
            <span className="flex-1 truncate">{c.title}</span>
            <Trash2 size={12} className="opacity-0 group-hover:opacity-60 shrink-0" onClick={(e) => handleDeleteConversation(c.id, e)} />
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <DashboardLayout>
      <div className="space-y-3 h-[calc(100vh-160px)] flex flex-col">
        <div className="flex items-center justify-between">
          <h1 className="font-[var(--font-display)] text-3xl font-medium">Ask Penny</h1>
          <button onClick={() => setSidebarOpen(true)} className="sm:hidden glass p-2 rounded-full"><Menu size={16} /></button>
        </div>

        {syncWarning && (
          <div className="glass px-4 py-2.5 flex items-center gap-2.5 text-xs" style={{ borderColor: 'var(--pw-gold-400)' }}>
            <AlertTriangle size={14} style={{ color: 'var(--pw-gold-400)' }} className="shrink-0" />
            Chat history isn't syncing — run the 0002_chat_conversations.sql migration in Supabase, or check your connection.
          </div>
        )}

        <div className="flex-1 flex gap-4 min-h-0">
          <div className="hidden sm:block">{sidebar}</div>

          <AnimatePresence>
            {sidebarOpen && (
              <>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 sm:hidden" style={{ background: 'rgba(6,18,13,0.5)' }} onClick={() => setSidebarOpen(false)} />
                <motion.div initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} className="fixed left-0 top-0 bottom-0 z-50 p-4 sm:hidden">
                  <button onClick={() => setSidebarOpen(false)} className="mb-2 opacity-60"><X size={18} /></button>
                  {sidebar}
                </motion.div>
              </>
            )}
          </AnimatePresence>

          <div className="glass-strong flex-1 flex flex-col p-5 min-h-0">
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {messages.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm flex items-start gap-2 ${m.role === 'user' ? 'text-white' : 'glass'}`} style={m.role === 'user' ? { background: 'var(--pw-emerald-600)' } : {}}>
                    {m.role === 'penny' && <Sparkles size={14} className="mt-0.5 shrink-0" style={{ color: 'var(--pw-gold-400)' }} />}
                    {m.text}
                  </div>
                </motion.div>
              ))}
              {loading && <div className="glass max-w-[60%] px-4 py-2.5 rounded-2xl text-sm opacity-60">Thinking…</div>}
              <div ref={endRef} />
            </div>
            <form onSubmit={send} className="flex items-center gap-2 glass rounded-full px-2 py-1.5 mt-3">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your spending…" className="flex-1 bg-transparent text-sm px-3 outline-none" />
              <button type="submit" disabled={loading} className="w-9 h-9 rounded-full grid place-items-center text-white shrink-0" style={{ background: 'var(--pw-emerald-600)' }}>
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
