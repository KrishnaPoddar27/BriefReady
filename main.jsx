import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const SAMPLE = 'Hi! We need a modern 5-page website with a contact form. Maybe a blog later. We need it by next Friday.'
const MARK = { confirmed: '✓ Confirmed', unclear: '? Unclear', missing: '! Missing' }
const CATEGORIES = ['Deliverable', 'Feature', 'Deadline', 'Budget', 'Content', 'Acceptance criteria', 'Out of scope']

function makeBrief(items) {
  const lines = CATEGORIES.map(c => {
    const found = items.filter(i => i.category === c && i.status === 'confirmed').map(i => i.label).join('; ')
    return `${c}: ${found || (c === 'Out of scope' ? 'None stated' : 'To be confirmed')}`
  })
  const open = items.filter(i => i.status !== 'confirmed').map(i => `- ${i.label}: to be confirmed`)
  return [...lines, '', 'Open points:', ...open].join('\n')
}

function Source({ text, items }) {
  const chars = Array.from(text), parts = []
  let at = 0
  items.filter(i => i.start !== null).sort((a, b) => a.start - b.start).forEach(i => {
    if (i.start < at) return
    parts.push(chars.slice(at, i.start).join(''))
    parts.push(<mark key={i.id} className={i.status} title={`${MARK[i.status]}: ${i.category}`}>{chars.slice(i.start, i.end).join('')}</mark>)
    at = i.end
  })
  return <p className="source">{parts}{chars.slice(at).join('')}</p>
}

function Copy({ text, label }) {
  const [msg, setMsg] = useState('')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setMsg('Copied') }
    catch { setMsg('Copy failed. Select the text and copy it.') }
    setTimeout(() => setMsg(''), 2500)
  }
  return <button className="secondary" onClick={copy}><span aria-live="polite">{msg || label}</span></button>
}

function App() {
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [brief, setBrief] = useState('')
  const [questions, setQuestions] = useState('')
  const [done, setDone] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run() {
    if (!text.trim()) return setError('Paste a project request first.')
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/analyse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
      if (!res.ok) throw new Error()
      const data = await res.json()
      setResult({ ...data, text }); setBrief(makeBrief(data.items)); setDone({})
      setQuestions(data.questions.map((q, n) => `${n + 1}. ${q.text}`).join('\n'))
    } catch { setError('The request could not be analysed. Check that the server is running and try again.') }
    setBusy(false)
  }

  const checks = result?.items.filter(i => i.status === 'confirmed' && ['Deliverable', 'Feature'].includes(i.category)) || []
  return <main>
    <header><h1>BriefReady</h1><p>See what the client said, and what you still need to ask.</p></header>
    <label htmlFor="req">Client’s request</label>
    <textarea id="req" rows="5" maxLength="5000" value={text} onChange={e => setText(e.target.value)} placeholder="Paste one chat or email request" />
    <p className="note">Leave out passwords, payment details and sensitive client information. Text is not stored. {text.length}/5000</p>
    <button onClick={run} disabled={busy}>{busy ? 'Analysing…' : result ? 'Analyse again (replaces edits)' : 'Analyse request'}</button>
    <button className="secondary" onClick={() => setText(SAMPLE)}>Use sample</button>
    {error && <p role="alert" className="error">{error}</p>}
    {result && <>
      {text !== result.text && <p role="status" className="error">The request has changed. Analyse again to update the results.</p>}
      <div className="columns">
        <section><h2>Original wording</h2><Source text={result.text} items={result.items} />
          {result.unmatched.length > 0 && <><h3>Not classified, so read these yourself</h3><ul>{result.unmatched.map((u, n) => <li key={n}>{u}</li>)}</ul></>}
        </section>
        <section><h2>Review</h2><ul className="items">{result.items.map(i => <li key={i.id}>
          <span className={'tag ' + i.status}>{MARK[i.status]}</span>
          <div><b>{i.category}{i.status !== 'missing' && `: ${i.label}`}</b><small>{i.note}</small></div></li>)}</ul></section>
      </div>
      <h2>Draft brief</h2>
      <textarea aria-label="Draft brief" rows="12" value={brief} onChange={e => setBrief(e.target.value)} />
      <Copy text={brief} label="Copy brief" />
      <h2>Deliverables checklist</h2>
      {checks.length ? checks.map(i => <label className="check" key={i.id}><input type="checkbox" checked={!!done[i.id]} onChange={e => setDone({ ...done, [i.id]: e.target.checked })} />{i.label}</label>) : <p>No confirmed deliverables yet. Ask the client first.</p>}
      {checks.length > 0 && <Copy text={checks.map(i => `[${done[i.id] ? 'x' : ' '}] ${i.label}`).join('\n')} label="Copy checklist" />}
      <h2>Questions for the client, most important first</h2>
      <textarea aria-label="Client questions" rows="9" value={questions} onChange={e => setQuestions(e.target.value)} />
      <Copy text={questions} label="Copy questions" />
    </>}
  </main>
}

createRoot(document.getElementById('root')).render(<App />)
