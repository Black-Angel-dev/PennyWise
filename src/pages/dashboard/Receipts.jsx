import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UploadCloud, Receipt as ReceiptIcon, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import EmptyState from '../../components/dashboard/EmptyState.jsx'
import { useTable } from '../../hooks/useTable.js'
import { useCategories } from '../../hooks/useCategories.js'
import { useUsage } from '../../hooks/useUsage.js'
import { useAuth } from '../../hooks/useAuth.jsx'
import { supabase } from '../../lib/supabase'
import { formatNaira } from '../../lib/categories.js'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

// PDFs aren't images — Gemini's vision input needs pixels, not a PDF file.
// This renders page 1 onto a canvas at 2x scale (sharper read on small text
// like masked account numbers), then hands back a PNG Blob that the rest of
// the pipeline treats exactly like a photo.
async function pdfFirstPageToImageBlob(file) {
  const buf = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise
  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: 2 })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export default function Receipts() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { rows, insert } = useTable('receipts')
  const { insert: insertExpense } = useTable('expenses')
  const { insert: insertIncome } = useTable('income')
  const { categories: expenseCategories, addCategory: addExpenseCategory } = useCategories('expense')
  const { categories: incomeCategories, addCategory: addIncomeCategory } = useCategories('income')
  const { plan, used, limit, remaining, atLimit, recordScan } = useUsage()
  // Queue of files currently being processed, each with its own status —
  // this is what makes "where did my result go" answerable: every file you
  // pick gets a visible row here (uploading → reading → done/error), instead
  // of one shared spinner that hides which file did what.
  const [queue, setQueue] = useState([])

  async function handleFiles(e) {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    e.target.value = '' // allow re-selecting the same file(s) later

    if (atLimit) {
      alert(`You've used all ${limit} AI receipt scans on your ${plan.name} plan this month. Upgrade on the Billing page to keep scanning, or use manual entry for now.`)
      return
    }
    // Cap this batch to whatever quota is actually left, so uploading 10
    // files with 3 remaining processes 3 and stops — not silently blocked
    // entirely, and not silently over the limit either.
    const allowed = files.slice(0, remaining)
    if (allowed.length < files.length) {
      alert(`Only ${remaining} scan(s) left on your ${plan.name} plan this month — reading the first ${allowed.length} of ${files.length}. Upgrade for more.`)
    }

    const jobs = allowed.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: file.name,
      status: 'uploading',
      error: '',
    }))
    setQueue((q) => [...jobs, ...q])

    // Sequential, not Promise.all — keeps the queue UI honest about which
    // file is being read right now instead of everything finishing at once.
    for (let i = 0; i < allowed.length; i++) {
      await processOne(allowed[i], jobs[i].id)
    }
  }

  function setJob(id, patch) {
    setQueue((q) => q.map((j) => (j.id === id ? { ...j, ...patch } : j)))
  }

  async function processOne(file, jobId) {
    try {
      const isPdf = file.type === 'application/pdf'
      const imageBlob = isPdf ? await pdfFirstPageToImageBlob(file) : file
      if (!imageBlob) throw new Error('Could not read that PDF page.')

      // 1. Upload to Supabase Storage
      const path = `${user.id}/${Date.now()}-${file.name.replace(/\.pdf$/i, '.png')}`
      const { error: uploadErr } = await supabase.storage.from('receipts').upload(path, imageBlob)
      if (uploadErr) throw new Error(`Upload failed: ${uploadErr.message}`)
      const { data: pub } = supabase.storage.from('receipts').getPublicUrl(path)

      // 2. Let Gemini actually read the image — not OCR text + regex
      // guessing. It sees the receipt the way a person would: it knows
      // "₦12,000.00" next to "Successful" is the amount, and "903****165"
      // is a masked account number, not a price.
      setJob(jobId, { status: 'reading' })
      const imageBase64 = await blobToBase64(imageBlob)
      const { data: resp, error: fnErr } = await supabase.functions.invoke('read-receipt', {
        body: {
          imageBase64,
          mimeType: 'image/png',
          categories: [...expenseCategories, ...incomeCategories],
        },
      })
      if (fnErr) {
        // supabase-js's default error here is just "Edge Function returned
        // a non-2xx status code" — true but useless. The function itself
        // always sends back a real reason in its JSON body; this pulls
        // that out instead of showing the generic wrapper message.
        let detail = fnErr.message
        try {
          const body = await fnErr.context?.json()
          if (body?.error) detail = body.error
        } catch { /* body wasn't JSON or already consumed — fall back to fnErr.message */ }
        throw new Error(detail)
      }
      if (!resp?.ok) throw new Error(resp?.error || 'Reading this receipt failed.')

      const { amount, description, date, type, category, confidence, outcome, counterparty_name, reference_id } = resp.result

      // If Gemini invented a category because nothing on your list fit
      // (instead of defaulting to "Other"), save it for real so it shows
      // up in Settings → Categories going forward, not just on this receipt.
      const knownForType = type === 'income' ? incomeCategories : expenseCategories
      if (category && !knownForType.includes(category)) {
        if (type === 'income') await addIncomeCategory(category)
        else await addExpenseCategory(category)
      }

      await insert({
        image_url: pub.publicUrl,
        guessed_amount: amount || null,
        guessed_category: category,
        guessed_type: type,
        guessed_description: description,
        outcome: outcome === 'failed' ? 'failed' : 'successful',
        reference_id: reference_id || null,
        counterparty_name: counterparty_name || null,
      })

      // 3. Post straight into income or expenses — but only if the
      // transaction actually went through. A failed/declined transfer is
      // still worth keeping a record of (that's what the receipts grid
      // below is for), it just shouldn't count toward real totals.
      if (amount && outcome !== 'failed') {
        const row = {
          description: description || 'Receipt scan',
          amount,
          category,
          date: date || new Date().toISOString().slice(0, 10),
          source: 'receipt_scan',
          reference_id: reference_id || null,
          counterparty_name: counterparty_name || null,
        }
        if (type === 'income') await insertIncome(row)
        else await insertExpense(row)
      }

      await recordScan()
      setJob(jobId, { status: 'done', amount, category, type, confidence, outcome })
    } catch (err) {
      // This used to be console.error only — silent from the user's point of
      // view. Now it lands right next to the file that failed.
      setJob(jobId, { status: 'error', error: err.message || 'Something went wrong reading this file.' })
    }
  }

  return (
    <>
      <div className="space-y-5">
        <p className="text-sm opacity-70">Snap or upload one or more receipts — Penny reads the actual image, figures out the amount, category, and whether it's income or an expense, then logs it. Images and PDFs both work.</p>

        <div className="glass px-4 py-2.5 flex items-center justify-between text-xs">
          <span className="opacity-70">{plan.name} plan · {used} of {limit} AI scans used this month{remaining <= 3 && remaining > 0 ? ` · ${remaining} left` : ''}</span>
          {atLimit && <a href="/billing" className="font-semibold" style={{ color: 'var(--pw-teal-600)' }}>Upgrade →</a>}
        </div>

        <label className="glass-strong flex flex-col items-center justify-center gap-3 p-10 cursor-pointer hover:scale-[1.005] transition-transform">
          <UploadCloud size={26} style={{ color: 'var(--pw-emerald-500)' }} />
          <p className="text-sm font-medium">Upload receipts (multiple allowed)</p>
          <p className="text-xs opacity-50">JPG, PNG, or PDF — pick several at once from your gallery or files</p>
          <input type="file" accept="image/*,application/pdf" multiple onChange={handleFiles} className="hidden" />
        </label>

        {queue.length > 0 && (
          <div className="glass-strong p-4 space-y-2">
            {queue.map((j) => (
              <div key={j.id} className="flex items-center gap-3 text-sm">
                {j.status === 'error' ? (
                  <AlertCircle size={16} style={{ color: 'var(--pw-coral-400)' }} className="shrink-0" />
                ) : j.status === 'done' ? (
                  <CheckCircle2 size={16} style={{ color: 'var(--pw-emerald-500)' }} className="shrink-0" />
                ) : (
                  <Loader2 size={16} className="animate-spin shrink-0" style={{ color: 'var(--pw-emerald-500)' }} />
                )}
                <span className="truncate flex-1">{j.name}</span>
                <span className="text-xs opacity-60 shrink-0">
                  {j.status === 'uploading' && 'Uploading…'}
                  {j.status === 'reading' && 'Reading…'}
                  {j.status === 'done' && (j.amount
                    ? j.outcome === 'failed'
                      ? `Failed transaction — read but not logged (would've been ${formatNaira(j.amount)})`
                      : `${formatNaira(j.amount)} · ${j.category} · ${j.type === 'income' ? 'income' : 'expense'}${j.confidence === 'low' ? ' · double-check this one' : ''}`
                    : 'Saved — no amount detected')}
                  {j.status === 'error' && j.error}
                </span>
              </div>
            ))}
          </div>
        )}

        {rows.length === 0 ? (
          <EmptyState icon={ReceiptIcon} title="No receipts yet" description="Scanned receipts and their detected category will show up here." />
        ) : (
          <div className="grid sm:grid-cols-3 gap-4">
            {rows.map((r) => (
              <div key={r.id} className="glass p-4">
                <img src={r.image_url} alt="Receipt" className="rounded-[12px] mb-3 h-32 w-full object-cover" />
                {r.outcome === 'failed' ? (
                  <p className="text-xs px-2 py-0.5 rounded-full inline-block mb-1" style={{ background: 'var(--pw-coral-400)', color: '#fff' }}>Failed — not counted</p>
                ) : (
                  <button
                    onClick={() => navigate(`/entries?type=${r.guessed_type === 'income' ? 'income' : 'expense'}&category=${encodeURIComponent(r.guessed_category)}`)}
                    className="text-xs px-2 py-0.5 rounded-full inline-block mb-1 hover:opacity-75 transition-opacity cursor-pointer"
                    style={{ background: 'var(--pw-mint-300)', color: '#0c2018' }}
                    title={`See all ${r.guessed_category} entries`}
                  >
                    {r.guessed_category}
                  </button>
                )}
                {r.guessed_description && <p className="text-xs opacity-60 truncate">{r.guessed_description}</p>}
                {r.counterparty_name && <p className="text-xs opacity-50 truncate">{r.counterparty_name}</p>}
                {r.guessed_amount && <p className="ledger-num text-sm font-semibold">{formatNaira(r.guessed_amount)}</p>}
                {r.reference_id && <p className="text-[10px] opacity-40 truncate mt-0.5">Ref: {r.reference_id}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
